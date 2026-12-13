import { money } from "./format";
import { ENGINE_VERSION, MODELS, getModel, type ModelInfo, type RateCard } from "./models";
import { meetsRequirement, tierFor } from "./tiers";
import type { TaskType, Tier, WorkloadLine } from "./types";

/**
 * COST ENGINE - pure, deterministic, no I/O, no AI.
 * ================================================
 * Levers are applied in a FIXED ORDER, each one working on the output of the
 * one before it. That is what stops double counting: every step's saving is
 * (cost before) - (cost after), so the steps telescope and always sum to the
 * total. A lever only counts when it genuinely lowers the bill.
 *
 *   0. Baseline    current model at list price for explicit-caching providers, or
 *                  at cached rates for models with automatic prompt caching (when eligible).
 *   1. Downgrade   pick the cheapest model that still meets the quality tier.
 *                  We choose by the cost AFTER caching+batch, so the later
 *                  levers are priced on the model we actually recommend (caching
 *                  savings on a model you replaced would not be real).
 *   2. Caching     cache the repeated prefix on the recommended model.
 *   3. Batch       move the share that can wait 24h to batch rates.
 *   4. Routing     send a share of EASY requests to a small model.
 *   5. Committed   Meterline's flat 20% off whatever is left (shown separately).
 *
 * Numbers are plain doubles: at these magnitudes (cents to millions of USD per
 * month) double precision is far more exact than our price inputs.
 */

// ---- Assumptions (all surfaced on the results page) --------------------------

export const ASSUMPTIONS = {
  /** Of the repeated prefix tokens, the share served from cache. The rest are cache writes/misses. */
  cacheHitRate: 0.9,
  /** Meterline's committed-capacity discount off list price. */
  committedDiscount: 0.2,
  /**
   * Share of requests we assume are "easy" enough for a small model, by task.
   * Not measured: these are conservative planning numbers. Real gateways classify per request.
   * Extraction is 0 because the downgrade lever already covers whole-line moves for it.
   */
  easyShare: { chat: 0.35, rag: 0.3, summarisation: 0.25, code: 0.15, agentic: 0.1, extraction: 0 } as Record<
    TaskType,
    number
  >,
  /** Routing targets must be at least this good (tier number, lower = better). */
  routingTargetMaxTier: 3 as Tier,
  /** A setup is "already efficient" when self-serve levers save less than this share of spend. */
  efficientThreshold: 0.05,
} as const;

// ---- Types -------------------------------------------------------------------

export type Lever = "downgrade" | "caching" | "batch" | "routing" | "committed";

export interface LeverStep {
  lever: Lever;
  applied: boolean;
  /** Dollars per month saved by this step alone. 0 when not applied. */
  savings: number;
  /** Monthly cost after this step. */
  costAfter: number;
  detail: string;
}

export interface ModelOption {
  modelId: string;
  name: string;
  provider: string;
  tier: Tier;
  /** Monthly cost on this model with caching + batch applied (where they help). */
  monthlyCost: number;
  savingsVsCurrent: number;
  isCurrent: boolean;
  tradeoff: string;
}

export interface LineResult {
  label: string;
  task: TaskType;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  currentCost: number;
  steps: LeverStep[];
  /** Cost after levers 1-4 (everything you can do without Meterline). */
  selfServeCost: number;
  /** Cost after the committed-capacity discount as well. */
  withMeterlineCost: number;
  selfServeSavings: number;
  totalSavings: number;
  routingTargetName?: string;
  routingCrossProvider?: boolean;
  topOptions: ModelOption[];
  reason: string;
  notes: string[];
}

export interface ReportResult {
  engineVersion: string;
  assumptions: typeof ASSUMPTIONS;
  lines: LineResult[];
  totals: {
    current: number;
    selfServe: number;
    withMeterline: number;
    selfServeSavings: number;
    totalSavings: number;
    annualSelfServeSavings: number;
    annualTotalSavings: number;
    byLever: Record<Lever, number>;
  };
}

// ---- Pricing primitives ------------------------------------------------------

interface Opts {
  caching: boolean;
  batch: boolean;
}
const NONE: Opts = { caching: false, batch: false };
const PER_MILLION = 1_000_000;

function activeListCard(model: ModelInfo, inputTokens: number): RateCard {
  return model.longContext && inputTokens > model.longContext.aboveInputTokens ? model.longContext.list : model.list;
}

function activeBatchCard(model: ModelInfo, inputTokens: number) {
  if (model.longContext && inputTokens > model.longContext.aboveInputTokens) {
    return model.longContext.batch ?? model.batch;
  }
  return model.batch;
}

function effectiveCachePrefix(model: ModelInfo, line: WorkloadLine) {
  const rawPrefix = line.inputTokens * line.prefixShare;
  const tail = model.uncachedTailTokens ?? 0;
  const tailApplies = line.task === "agentic" && tail > 0;
  const prefix = tailApplies ? Math.min(rawPrefix, Math.max(0, line.inputTokens - tail)) : rawPrefix;
  return { rawPrefix, prefix, tailReduced: tailApplies && prefix < rawPrefix - 1e-9 };
}

/** Dollar cost of ONE request on `model` under `opts`. */
function perRequest(model: ModelInfo, line: WorkloadLine, opts: Opts): number {
  const batchCard = activeBatchCard(model, line.inputTokens);
  const useBatch = opts.batch && batchCard !== undefined;
  const card: RateCard = useBatch ? batchCard! : activeListCard(model, line.inputTokens);
  // Groq-style: batch and cache discounts do not combine, so batch requests skip the cache.
  const cacheAllowed = !(useBatch && batchCard!.stacksWithCache === false);
  const { rawPrefix, prefix } = effectiveCachePrefix(model, line);
  const meetsCacheMin = model.minCacheTokens === undefined || rawPrefix >= model.minCacheTokens;
  const canCache = opts.caching && cacheAllowed && card.cacheRead !== undefined && prefix > 0 && meetsCacheMin;

  let inputCost: number;
  if (canCache) {
    const hit = prefix * ASSUMPTIONS.cacheHitRate;
    const miss = prefix - hit;
    const rest = line.inputTokens - prefix;
    // Misses are cache writes where the provider charges for writes, else plain input.
    inputCost = hit * card.cacheRead! + miss * (card.cacheWrite ?? card.input) + rest * card.input;
  } else {
    inputCost = line.inputTokens * card.input;
  }
  return (inputCost + line.outputTokens * card.output) / PER_MILLION;
}

/** Monthly cost: batchShare of requests use batch rates (when the model has them). */
function monthlyCost(model: ModelInfo, line: WorkloadLine, opts: Opts): number {
  const batchCard = activeBatchCard(model, line.inputTokens);
  const b = opts.batch && batchCard ? line.batchShare : 0;
  const standard = perRequest(model, line, { caching: opts.caching, batch: false });
  const batched = b > 0 ? perRequest(model, line, { caching: opts.caching, batch: true }) : 0;
  return line.requestsPerMonth * ((1 - b) * standard + b * batched);
}

/** Cost after caching then batch, each kept only if it actually lowers the cost. */
function leveredCosts(model: ModelInfo, line: WorkloadLine) {
  const c0 = monthlyCost(model, line, NONE);
  const withCache = monthlyCost(model, line, { caching: true, batch: false });
  const cachingApplied = withCache < c0 - 1e-12;
  const c1 = cachingApplied ? withCache : c0;
  const withBatch = monthlyCost(model, line, { caching: cachingApplied, batch: true });
  const batchApplied = withBatch < c1 - 1e-12;
  const c2 = batchApplied ? withBatch : c1;
  return { c0, c1, c2, cachingApplied, batchApplied };
}

function routingFor(model: ModelInfo, modelCostAfterBatch: number, line: WorkloadLine) {
  const easy = ASSUMPTIONS.easyShare[line.task];
  if (line.quality === "frontier" || easy <= 0) {
    return { routingSaving: 0, routingTargetName: undefined, routingCrossProvider: false };
  }
  const targets = MODELS.filter(
    (t) =>
      t.id !== model.id &&
      tierFor(t, line.task) <= ASSUMPTIONS.routingTargetMaxTier &&
      leveredCosts(t, line).c2 < modelCostAfterBatch - 1e-9,
  );
  const sameProvider = targets.filter((t) => t.provider === model.provider);
  const pool = (sameProvider.length > 0 ? sameProvider : targets).sort(
    (a, b) => leveredCosts(a, line).c2 - leveredCosts(b, line).c2 || a.id.localeCompare(b.id),
  );
  const target = pool[0];
  if (!target) {
    return { routingSaving: 0, routingTargetName: undefined, routingCrossProvider: false };
  }
  return {
    routingSaving: easy * (modelCostAfterBatch - leveredCosts(target, line).c2),
    routingTargetName: target.name,
    routingCrossProvider: target.provider !== model.provider,
  };
}

type ScoredModel = { m: ModelInfo } & ReturnType<typeof leveredCosts>;

// ---- Per-line analysis -------------------------------------------------------

const pct = (x: number) => `${Math.round(x * 100)}%`;

function isCacheSkippedByMin(model: ModelInfo, line: WorkloadLine): boolean {
  const prefixTokens = line.inputTokens * line.prefixShare;
  return (
    line.prefixShare > 0 &&
    activeListCard(model, line.inputTokens).cacheRead !== undefined &&
    model.minCacheTokens !== undefined &&
    prefixTokens < model.minCacheTokens
  );
}

function tradeoff(currentRow: ScoredModel, option: ScoredModel, line: WorkloadLine): string {
  const skippedNote = isCacheSkippedByMin(option.m, line)
    ? `no caching benefit: prefix below the ${option.m.minCacheTokens!.toLocaleString("en-US")}-token minimum`
    : undefined;

  if (option.m.id === currentRow.m.id) {
    const applied: string[] = [];
    if (option.cachingApplied) applied.push("caching");
    if (option.batchApplied) applied.push("batch");
    const baseText =
      applied.length === 0
        ? "Your current model at list price"
        : `Your current model, with ${applied.join(" and ")} applied`;
    return skippedNote ? `${baseText}; ${skippedNote}.` : `${baseText}.`;
  }

  const diff = tierFor(option.m, line.task) - tierFor(currentRow.m, line.task);
  const tierText =
    diff === 0
      ? "Same quality tier"
      : diff < 0
        ? `${-diff} tier${-diff > 1 ? "s" : ""} higher`
        : `${diff} tier${diff > 1 ? "s" : ""} lower (eval first)`;

  const curLevers: string[] = [];
  if (currentRow.cachingApplied) curLevers.push("caching");
  if (currentRow.batchApplied) curLevers.push("batch");
  const keepDesc =
    curLevers.length > 0
      ? `keeping ${currentRow.m.name} with ${curLevers.join(" and ")}`
      : `keeping ${currentRow.m.name} at list price`;

  const delta = currentRow.c2 - option.c2;
  const costText =
    money(option.c2) === money(currentRow.c2)
      ? "same monthly cost"
      : delta > 0
        ? `saves ${money(delta)}/month vs ${keepDesc}`
        : `costs ${money(-delta)}/month more than ${keepDesc}`;

  const providerText =
    option.m.provider === currentRow.m.provider ? "same provider" : "switches provider (re-test prompts and tools)";

  return [tierText, costText, skippedNote, providerText].filter(Boolean).join("; ") + ".";
}

export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  const notes: string[] = [];
  const baseline = monthlyCost(current, line, NONE);

  // --- Candidate set: current model + qualifying models with unlevered cost <= baseline.
  const candidates = MODELS.filter(
    (m) =>
      m.id === current.id ||
      (meetsRequirement(m, line.task, line.quality) && monthlyCost(m, line, NONE) <= baseline * (1 + 1e-9)),
  );
  const scored: ScoredModel[] = candidates.map((m) => ({ m, ...leveredCosts(m, line) }));
  const minPostLever = Math.min(...scored.map((s) => s.c2));
  const nearBest = scored.filter((s) => s.c2 <= minPostLever * 1.005 + 0.005);
  nearBest.sort((a, b) => {
    const aCur = a.m.id === current.id ? 0 : 1;
    const bCur = b.m.id === current.id ? 0 : 1;
    if (aCur !== bCur) return aCur - bCur;
    const aProv = a.m.provider === current.provider ? 0 : 1;
    const bProv = b.m.provider === current.provider ? 0 : 1;
    if (aProv !== bProv) return aProv - bProv;
    if (Math.abs(a.c2 - b.c2) > 1e-9) return a.c2 - b.c2;
    const tierDiff = tierFor(a.m, line.task) - tierFor(b.m, line.task);
    if (tierDiff !== 0) return tierDiff;
    return a.m.id.localeCompare(b.m.id);
  });
  const best = nearBest[0];
  const switched = best.m.id !== current.id;
  const own = scored.find((s) => s.m.id === current.id)!;
  const autoCached = current.cacheMode === "automatic" && own.cachingApplied;
  const spendToday = autoCached ? own.c1 : baseline;
  const meetsQuality = meetsRequirement(best.m, line.task, line.quality);

  if (!meetsRequirement(current, line.task, line.quality) && meetsQuality) {
    notes.push(
      "Your current model is below the quality level you asked for; the recommended model meets it without raising list spend.",
    );
  }
  if (best.m.cacheMode === "automatic" && best.cachingApplied) {
    notes.push(
      best.m.provider === "google"
        ? `Google documents implicit caching on ${best.m.name} as opportunistic with no guaranteed hits, so the ${pct(ASSUMPTIONS.cacheHitRate)} cache hit rate is an assumption.`
        : `${best.m.name} caches repeated prefixes automatically: the ${pct(ASSUMPTIONS.cacheHitRate)} cache hit rate is an assumption, and real hit rates depend on how stable the prompt prefix is and on request cadence.`,
    );
  }
  const tailBest = effectiveCachePrefix(best.m, line);
  const tailCurrent = effectiveCachePrefix(current, line);
  if (best.cachingApplied && tailBest.tailReduced) {
    notes.push(
      `${best.m.name} (${line.task}) recomputes the trailing ${best.m.uncachedTailTokens!.toLocaleString("en-US")} input tokens at standard input rates, reducing the cached prefix from ${Math.round(tailBest.rawPrefix).toLocaleString("en-US")} to ${Math.round(tailBest.prefix).toLocaleString("en-US")} tokens.`,
    );
  } else if (switched && own.cachingApplied && tailCurrent.tailReduced) {
    notes.push(
      `${current.name} (${line.task}) recomputes the trailing ${current.uncachedTailTokens!.toLocaleString("en-US")} input tokens at standard input rates, reducing its cached prefix from ${Math.round(tailCurrent.rawPrefix).toLocaleString("en-US")} to ${Math.round(tailCurrent.prefix).toLocaleString("en-US")} tokens.`,
    );
  }
  if (best.m.batch?.stacksWithCache === false && line.batchShare > 0) {
    notes.push(`${best.m.name}: batch and cache discounts do not combine on this provider.`);
  }
  if (!activeBatchCard(best.m, line.inputTokens) && line.batchShare > 0) {
    notes.push(`${best.m.name} has no verified batch pricing, so batch savings are not counted.`);
  }
  if (best.m.longContext && line.inputTokens > best.m.longContext.aboveInputTokens) {
    notes.push(
      `${best.m.name} uses long-context rates above ${best.m.longContext.aboveInputTokens.toLocaleString("en-US")} input tokens.`,
    );
  } else if (current.longContext && line.inputTokens > current.longContext.aboveInputTokens) {
    notes.push(
      `${current.name} uses long-context rates above ${current.longContext.aboveInputTokens.toLocaleString("en-US")} input tokens.`,
    );
  }

  // --- Step 1: downgrade (vs spendToday; includes switching to an already-cached target when autoCached).
  const downgradeSaving = switched ? Math.max(0, spendToday - (autoCached ? best.c1 : best.c0)) : 0;
  const downgraded = switched && downgradeSaving > 1e-9;
  const steps: LeverStep[] = [
    {
      lever: "downgrade",
      applied: downgraded,
      savings: downgradeSaving,
      costAfter: spendToday - downgradeSaving,
      detail: !switched
        ? meetsQuality
          ? "Keep current model: no cheaper alternative beats it enough to justify switching."
          : "Current model is below the requested quality tier; no cheaper model meets it."
        : downgraded
          ? `Move ${current.name} to ${best.m.name}: cheapest model that still meets "${line.quality.replace("_", " ")}" for ${line.task}.`
          : `Switch ${current.name} to ${best.m.name} (same base price; saves more once caching applies).`,
    },
  ];
  const model = switched ? best.m : current;
  const lv = best;
  let running = steps[0].costAfter;

  // --- Step 2: caching on the model we actually recommend (not credited again if current already auto-caches).
  const cachingAppliedStep = !autoCached && lv.cachingApplied;
  const cacheSaving = cachingAppliedStep ? Math.max(0, running - lv.c1) : 0;
  const prefixTokens = line.inputTokens * line.prefixShare;
  const activeCard = activeListCard(model, line.inputTokens);
  const cacheBelowMin =
    !lv.cachingApplied &&
    line.prefixShare > 0 &&
    activeCard.cacheRead !== undefined &&
    model.minCacheTokens !== undefined &&
    prefixTokens < model.minCacheTokens;

  steps.push({
    lever: "caching",
    applied: cachingAppliedStep,
    savings: cacheSaving,
    costAfter: running - cacheSaving,
    detail: cachingAppliedStep
      ? `Cache the ${pct(line.prefixShare)} repeated prefix on ${model.name} (assumes ${pct(ASSUMPTIONS.cacheHitRate)} cache hits).`
      : autoCached
        ? switched && (model.provider === "anthropic" || model.cacheMode === "explicit") && lv.cachingApplied
          ? `Your current model already caches automatically. Turn prompt caching on in ${model.name}: this price depends on it.`
          : "Your current model already caches automatically."
        : line.prefixShare === 0
          ? "No repeated prefix reported."
          : cacheBelowMin
            ? `Repeated prefix is ${Math.round(prefixTokens)} tokens, below ${model.name}'s minimum cacheable length (${model.minCacheTokens}): no caching saving counted.`
            : `${model.name} has no cache discount that lowers this bill.`,
  });
  running -= cacheSaving;

  if (autoCached) {
    if (switched && (model.provider === "anthropic" || model.cacheMode === "explicit") && lv.cachingApplied) {
      notes.push(`Turn prompt caching on in ${model.name}: this price depends on it.`);
    } else if (!(best.m.cacheMode === "automatic" && best.cachingApplied)) {
      notes.push("Your current model already caches automatically.");
    }
  }

  // Note when an assumed cache minimum prevented caching on the recommended or a qualifying candidate.
  const assumedBlocker = candidates.find(
    (m) =>
      m.minCacheTokensAssumed &&
      line.prefixShare > 0 &&
      activeListCard(m, line.inputTokens).cacheRead !== undefined &&
      m.minCacheTokens !== undefined &&
      prefixTokens < m.minCacheTokens,
  );
  if (assumedBlocker) {
    notes.push(
      `Caching minimum (${assumedBlocker.minCacheTokens!.toLocaleString("en-US")} tokens) on ${assumedBlocker.name} is assumed because the official docs do not publish a per-model floor, so caching was not counted for this ${Math.round(prefixTokens)}-token prefix.`,
    );
  }

  // --- Step 3: batch, on top of whatever caching decided.
  const batchSaving = lv.batchApplied ? Math.max(0, running - lv.c2) : 0;
  steps.push({
    lever: "batch",
    applied: lv.batchApplied,
    savings: batchSaving,
    costAfter: running - batchSaving,
    detail: lv.batchApplied
      ? `Run the ${pct(line.batchShare)} of requests that can wait 24h through batch pricing.`
      : line.batchShare === 0
        ? "No traffic reported as able to wait."
        : "No verified batch discount for this model.",
  });
  running -= batchSaving;

  // --- Step 4: routing easy requests to a smaller model (never for "must stay frontier").
  const route = routingFor(model, lv.c2, line);
  const routingSaving = route.routingSaving;
  const routingTargetName = route.routingTargetName;
  const routingCrossProvider = route.routingCrossProvider ? true : undefined;
  if (routingCrossProvider && routingTargetName) {
    const suffix =
      line.task === "agentic" || line.task === "code"
        ? " (critical for agentic and code workflows with tool calls)."
        : ".";
    notes.push(
      `Routing to ${routingTargetName} mixes two providers' API and tool-call formats in one workflow${suffix}`,
    );
  }
  const easy = ASSUMPTIONS.easyShare[line.task];
  steps.push({
    lever: "routing",
    applied: routingSaving > 1e-9,
    savings: routingSaving,
    costAfter: running - routingSaving,
    detail:
      routingSaving > 1e-9
        ? `Route ~${pct(easy)} of easy ${line.task} requests to ${routingTargetName}; the rest stay on ${model.name}. The split is an assumption, not measured.`
        : line.quality === "frontier"
          ? "Skipped: you require frontier quality on every request."
          : "No smaller model is cheap and good enough to route to.",
  });
  running -= routingSaving;

  // --- Step 5: Meterline committed capacity (flat discount, shown separately).
  const committedSaving = running * ASSUMPTIONS.committedDiscount;
  steps.push({
    lever: "committed",
    applied: committedSaving > 0,
    savings: committedSaving,
    costAfter: running - committedSaving,
    detail: `Meterline committed capacity: assumed flat ${pct(ASSUMPTIONS.committedDiscount)} off list price on the remaining spend.`,
  });

  const selfServeCost = running;
  const withMeterlineCost = running - committedSaving;

  // --- Top-3 options table: if model meets requirement, recommended first + next cheapest + current;
  // otherwise list the cheapest qualifying models first so the upgrade cost is clear.
  const allQualifying: ScoredModel[] = MODELS.filter((m) => meetsRequirement(m, line.task, line.quality))
    .map((m) => ({ m, ...leveredCosts(m, line) }))
    .sort((a, b) => a.c2 - b.c2 || tierFor(a.m, line.task) - tierFor(b.m, line.task) || a.m.id.localeCompare(b.m.id));
  let picked: ScoredModel[];
  if (meetsQuality) {
    picked = [best];
    for (const q of allQualifying) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.m.id === q.m.id)) picked.push(q);
    }
    if (!picked.some((p) => p.m.id === current.id)) {
      if (picked.length < 3) picked.push(own);
      else picked[2] = own;
    }
  } else {
    picked = allQualifying.slice(0, 2);
    if (!picked.some((p) => p.m.id === current.id)) picked.push(own);
  }

  const topOptions: ModelOption[] = picked.map((s) => ({
    modelId: s.m.id,
    name: s.m.name,
    provider: s.m.provider,
    tier: tierFor(s.m, line.task),
    monthlyCost: s.c2,
    savingsVsCurrent: spendToday - s.c2,
    isCurrent: s.m.id === current.id,
    tradeoff: tradeoff(own, s, line),
  }));

  return {
    label: line.label,
    task: line.task,
    currentModelId: current.id,
    currentModelName: current.name,
    recommendedModelId: model.id,
    recommendedModelName: model.name,
    currentCost: spendToday,
    steps,
    selfServeCost,
    withMeterlineCost,
    selfServeSavings: spendToday - selfServeCost,
    totalSavings: spendToday - withMeterlineCost,
    routingTargetName,
    ...(routingCrossProvider ? { routingCrossProvider } : {}),
    topOptions,
    reason: buildReason(steps, current, model, line, own, allQualifying[0], routingTargetName),
    notes,
  };
}

/** One deterministic sentence explaining the biggest moves. */
function buildReason(
  steps: LeverStep[],
  current: ModelInfo,
  model: ModelInfo,
  line: WorkloadLine,
  currentRow: ScoredModel,
  cheapestQualifying?: ScoredModel,
  target?: string,
): string {
  if (!meetsRequirement(model, line.task, line.quality)) {
    if (!cheapestQualifying) {
      return `${current.name} is below the quality you asked for, and no model in the registry meets it.`;
    }
    const extra = cheapestQualifying.c2 - currentRow.c2;
    return extra > 1e-9
      ? `${current.name} is below the quality you asked for. The cheapest model that meets it costs about ${money(extra)}/month more.`
      : `${current.name} is below the quality you asked for. The cheapest model that meets it (${cheapestQualifying.m.name}) costs about ${money(cheapestQualifying.c2)}/month.`;
  }
  const applied = steps.filter((s) => s.applied && s.lever !== "committed").map((s) => s.lever);
  const parts: string[] = [];
  if (model.id !== current.id && !applied.includes("downgrade")) {
    parts.push(`switch to ${model.name}`);
  }
  for (const l of applied) {
    if (l === "downgrade") parts.push(`switch to ${model.name}`);
    else if (l === "caching") parts.push("cache the repeated prefix");
    else if (l === "batch") parts.push(`batch the ${pct(line.batchShare)} that can wait`);
    else parts.push(`route easy requests to ${target}`);
  }
  if (parts.length === 0) {
    return "Already efficient for this requirement; only committed capacity lowers the bill further.";
  }
  const sentence = parts.join(", then ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

// ---- Whole-report analysis ---------------------------------------------------

export function analyseWorkload(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(analyseLine);
  const byLever: Record<Lever, number> = { downgrade: 0, caching: 0, batch: 0, routing: 0, committed: 0 };
  for (const r of results) for (const s of r.steps) byLever[s.lever] += s.savings;

  const sum = (f: (r: LineResult) => number) => results.reduce((acc, r) => acc + f(r), 0);
  const current = sum((r) => r.currentCost);
  const selfServe = sum((r) => r.selfServeCost);
  const withMeterline = sum((r) => r.withMeterlineCost);

  return {
    engineVersion: ENGINE_VERSION,
    assumptions: ASSUMPTIONS,
    lines: results,
    totals: {
      current,
      selfServe,
      withMeterline,
      selfServeSavings: current - selfServe,
      totalSavings: current - withMeterline,
      annualSelfServeSavings: (current - selfServe) * 12,
      annualTotalSavings: (current - withMeterline) * 12,
      byLever,
    },
  };
}

/** Exposed for tests: monthly cost of a line on one specific model under chosen levers. */
export function costOnModel(modelId: string, line: WorkloadLine, opts: Opts): number {
  const model = getModel(modelId);
  if (!model) throw new Error(`Unknown model: ${modelId}`);
  return monthlyCost(model, line, opts);
}

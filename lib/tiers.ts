import type { ModelInfo } from "./models";
import type { QualityReq, TaskType, Tier } from "./types";

/**
 * QUALITY TIERS
 * -------------
 * Tier 1 = frontier, 2 = strong, 3 = capable, 4 = light.  Lower is better.
 *
 * Each model has one `baseTier` (see models.ts). Small/light models are weaker on
 * code and multi-step agents than on extraction or summaries, so they take a
 * one-tier penalty on those tasks. The reasoning and sources are in MODEL_TIERS.md.
 */
const SMALL_MODEL_PENALTY: Partial<Record<TaskType, number>> = { code: 1, agentic: 1 };

export function tierFor(model: ModelInfo, task: TaskType): Tier {
  const penalty = model.cls === "small" ? (SMALL_MODEL_PENALTY[task] ?? 0) : 0;
  return Math.min(4, model.baseTier + penalty) as Tier;
}

/**
 * The worst tier (highest number) we will recommend for each task + quality ask.
 * "Must stay frontier" always means tier 1. Harder tasks demand stronger models.
 */
const REQUIRED_TIER: Record<QualityReq, Record<TaskType, Tier>> = {
  frontier: { chat: 1, extraction: 1, summarisation: 1, code: 1, rag: 1, agentic: 1 },
  good_enough: { chat: 2, extraction: 3, summarisation: 3, code: 2, rag: 2, agentic: 2 },
  cheapest: { chat: 3, extraction: 4, summarisation: 3, code: 3, rag: 3, agentic: 3 },
};

export function requiredTier(task: TaskType, quality: QualityReq): Tier {
  return REQUIRED_TIER[quality][task];
}

export function meetsRequirement(model: ModelInfo, task: TaskType, quality: QualityReq): boolean {
  return tierFor(model, task) <= requiredTier(task, quality);
}

export const TIER_LABEL: Record<Tier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Capable",
  4: "Light",
};

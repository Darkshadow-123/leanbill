import { describe, expect, it } from "vitest";
import { ASSUMPTIONS, analyseLine, analyseWorkload, costOnModel } from "@/lib/engine";
import { money } from "@/lib/format";
import { MODELS, getModel } from "@/lib/models";
import { isSelfServeEfficient, savingsBand } from "@/lib/messaging";
import { tierFor } from "@/lib/tiers";
import type { WorkloadLine } from "@/lib/types";

const base: WorkloadLine = {
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  inputTokens: 2_000,
  outputTokens: 400,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.6,
  batchShare: 0,
};

describe("cost engine", () => {
  it("1. baseline cost matches a hand-computed value", () => {
    const r = analyseLine({ ...base, modelId: "claude-opus-5-5", requestsPerMonth: 1000, inputTokens: 1000, outputTokens: 500, prefixShare: 0 });
    expect(r.currentCost).toBeCloseTo(14, 9);
  });

  it("2. 'must stay frontier' only ever recommends tier-1 models and never routes", () => {
    const r = analyseLine({ ...base, quality: "frontier" });
    expect(tierFor(getModel(r.recommendedModelId)!, "chat")).toBe(1);
    expect(r.steps.find((s) => s.lever === "routing")!.applied).toBe(false);
  });

  it("3. NO DOUBLE COUNTING: step savings telescope exactly to the total", () => {
    const r = analyseLine({ ...base, batchShare: 0.5 });
    const sumSteps = r.steps.reduce((a, s) => a + s.savings, 0);
    expect(sumSteps).toBeCloseTo(r.currentCost - r.withMeterlineCost, 6);
    let running = r.currentCost;
    for (const s of r.steps) {
      running -= s.savings;
      expect(s.costAfter).toBeCloseTo(running, 6);
    }
  });

  it("4. caching is priced on the RECOMMENDED model, not the one being replaced", () => {
    const line: WorkloadLine = { ...base, batchShare: 0 };
    const r = analyseLine(line);
    const rec = getModel(r.recommendedModelId)!;
    expect(rec.id).not.toBe(line.modelId);
    const prefix = line.inputTokens * line.prefixShare;
    const h = ASSUMPTIONS.cacheHitRate;
    const cachedPerReq = prefix * h * rec.list.cacheRead! + prefix * (1 - h) * (rec.list.cacheWrite ?? rec.list.input);
    const uncachedPerReq = prefix * rec.list.input;
    const expected = (line.requestsPerMonth * (uncachedPerReq - cachedPerReq)) / 1e6;
    expect(r.steps[1].savings).toBeCloseTo(expected, 6);
    const orig = getModel(line.modelId)!;
    const naive = (line.requestsPerMonth * (prefix * orig.list.input - (prefix * h * orig.list.cacheRead! + prefix * (1 - h) * (orig.list.cacheWrite ?? orig.list.input)))) / 1e6;
    expect(r.steps[1].savings).toBeLessThan(naive);
  });

  it("5. batch savings scale with the batchable share and are zero when nothing can wait", () => {
    const f = { ...base, quality: "frontier" as const, prefixShare: 0 };
    const none = analyseLine({ ...f, batchShare: 0 }).steps.find((s) => s.lever === "batch")!;
    const half = analyseLine({ ...f, batchShare: 0.5 }).steps.find((s) => s.lever === "batch")!;
    const all = analyseLine({ ...f, batchShare: 1 }).steps.find((s) => s.lever === "batch")!;
    expect(none.savings).toBe(0);
    expect(half.savings).toBeGreaterThan(0);
    expect(all.savings).toBeCloseTo(half.savings * 2, 6);
  });

  it("6. the 20% committed discount applies once, last, on the remaining spend", () => {
    const r = analyseLine(base);
    const committed = r.steps[r.steps.length - 1];
    expect(committed.lever).toBe("committed");
    expect(committed.savings).toBeCloseTo(r.selfServeCost * ASSUMPTIONS.committedDiscount, 6);
    expect(r.withMeterlineCost).toBeCloseTo(r.selfServeCost * 0.8, 6);
  });

  it("7. Groq batch does not stack with caching, while Anthropic's does (provider rules respected)", () => {
    const line: WorkloadLine = { ...base, prefixShare: 0.5, batchShare: 1 };
    const groqBatch = costOnModel("gpt-oss-120b", line, { caching: false, batch: true });
    const groqBoth = costOnModel("gpt-oss-120b", line, { caching: true, batch: true });
    expect(groqBoth).toBeCloseTo(groqBatch, 9);
    const sonnetBatch = costOnModel("claude-sonnet-5-5", line, { caching: false, batch: true });
    const sonnetBoth = costOnModel("claude-sonnet-5-5", line, { caching: true, batch: true });
    expect(sonnetBoth).toBeLessThan(sonnetBatch);
  });

  it("8. a setup that is already the cheapest gets no invented savings", () => {
    const r = analyseWorkload([{ ...base, modelId: "ministral-3-3b", task: "extraction", quality: "cheapest", requestsPerMonth: 1000, inputTokens: 300, outputTokens: 50, prefixShare: 0, batchShare: 0 }]);
    expect(r.totals.selfServeSavings).toBeGreaterThanOrEqual(0);
    expect(r.totals.selfServeSavings / r.totals.current).toBeLessThan(0.05);
    expect(savingsBand(r.totals)).toBe("low");
  });

  it("9. totals equal the sum of the lines and the per-lever chart sums to total savings", () => {
    const r = analyseWorkload([
      base,
      { ...base, label: "Nightly tagging", modelId: "claude-opus-5-5", task: "extraction", requestsPerMonth: 6_000_000, inputTokens: 600, outputTokens: 20, batchShare: 1, prefixShare: 0.4 },
    ]);
    const lineSum = r.lines.reduce((a, l) => a + l.currentCost, 0);
    expect(r.totals.current).toBeCloseTo(lineSum, 6);
    const leverSum = Object.values(r.totals.byLever).reduce((a, b) => a + b, 0);
    expect(leverSum).toBeCloseTo(r.totals.totalSavings, 6);
    expect(r.totals.annualTotalSavings).toBeCloseTo(r.totals.totalSavings * 12, 6);
  });

    it("10. invariants hold across all models, tasks and quality asks (steps telescope, no negative savings)", () => {
      const tasks = ["chat", "extraction", "summarisation", "code", "rag", "agentic"] as const;
      const quals = ["frontier", "good_enough", "cheapest"] as const;
        for (const m of MODELS) for (const t of tasks) for (const q of quals) {
          const r = analyseLine({ ...base, modelId: m.id, inputTokens: 10_000, task: t, quality: q, batchShare: 0.3, prefixShare: 0.5 });
          let running = r.currentCost;
          for (const s of r.steps) {
            expect(s.savings).toBeGreaterThanOrEqual(-1e-9);
            running -= s.savings;
            expect(s.costAfter).toBeCloseTo(running, 6);
          }
          expect(r.withMeterlineCost).toBeLessThanOrEqual(r.currentCost + 1e-9);
        }
      });

    it("11. high-volume wasteful setups land in the Meterline band", () => {
      const r = analyseWorkload([{ ...base, requestsPerMonth: 2_000_000 }]);
      expect(savingsBand(r.totals)).toBe("high");
    });

    it("12. Carbon-vs-Opus: recommends Gemini 4 Carbon when caching beats tied list price", () => {
      const r = analyseLine({
        label: "Frontier agent",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 750_000,
        inputTokens: 10_000,
        outputTokens: 1_500,
        task: "agentic",
        quality: "frontier",
        prefixShare: 0.5,
        batchShare: 0,
      });
      expect(r.recommendedModelId).toBe("gemini-4-carbon");
      expect(r.steps[0].savings).toBe(0);
      expect(r.selfServeCost).toBeLessThan(costOnModel("claude-opus-5-5", {
        label: "Frontier agent", modelId: "claude-opus-5-5", requestsPerMonth: 750_000,
        inputTokens: 10_000, outputTokens: 1_500, task: "agentic", quality: "frontier", prefixShare: 0.5, batchShare: 0,
      }, { caching: true, batch: false }));
    });

    it("13. tie-break prefers current provider on cost ties and stays put under 0.5% saving", () => {
      // Tied cost between GPT-6 Luna and Claude Haiku 5.5 -> current provider (anthropic) wins.
      const tie = analyseLine({
        label: "Docs",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 150_000,
        inputTokens: 8_000,
        outputTokens: 1_000,
        task: "summarisation",
        quality: "good_enough",
        prefixShare: 0.2,
        batchShare: 0.8,
      });
      expect(tie.recommendedModelId).toBe("claude-haiku-5-5");

      // Carbon saves <0.5% over Opus when output dominates -> stay on Opus.
      const stay = analyseLine({
        label: "Heavy output frontier",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 100_000,
        inputTokens: 10_000,
        outputTokens: 4_000,
        task: "agentic",
        quality: "frontier",
        prefixShare: 0.45,
        batchShare: 0,
      });
      expect(stay.recommendedModelId).toBe("claude-opus-5-5");
    });

    it("14. topOptions has up to 3 rows, recommended first, and includes pricier qualifying options", () => {
      const r = analyseLine({ ...base, modelId: "claude-opus-5-5", quality: "frontier" });
      expect(r.topOptions).toHaveLength(3);
      expect(r.topOptions[0].modelId).toBe(r.recommendedModelId);
      expect(r.topOptions.some((o) => o.monthlyCost > r.currentCost)).toBe(true);
      expect(r.topOptions.some((o) => o.isCurrent)).toBe(true);
    });

    it("15. minCacheTokens blocks caching on short prompts and allows 5,000-token prefixes", () => {
      for (const m of MODELS.filter((x) => (x.minCacheTokens ?? 0) > 100)) {
        const short = analyseLine({ ...base, modelId: m.id, inputTokens: 200, prefixShare: 0.5, quality: "frontier" });
        expect(short.steps.find((s) => s.lever === "caching")!.applied).toBe(false);
      }
      const mistralShort = analyseLine({ ...base, modelId: "mistral-large-4", inputTokens: 100, prefixShare: 0.5, quality: "frontier" });
      expect(mistralShort.steps.find((s) => s.lever === "caching")!.applied).toBe(false);

      const long = analyseLine({ ...base, modelId: "gemini-4-carbon", inputTokens: 10_000, prefixShare: 0.5, quality: "frontier" });
      expect(long.steps.find((s) => s.lever === "caching")!.applied).toBe(true);
    });

    it("16. Claude Haiku 5.5 applies long-context rates strictly above 100K input tokens", () => {
      const shortLine: WorkloadLine = { ...base, modelId: "claude-haiku-5-5", requestsPerMonth: 1_000, inputTokens: 100_000, outputTokens: 1_000, prefixShare: 0, batchShare: 0 };
      const longLine: WorkloadLine = { ...shortLine, inputTokens: 120_000 };
      // Below/at 100K: 1000 * (100_000*0.1 + 1000*0.5)/1e6 = $10.50
      expect(costOnModel("claude-haiku-5-5", shortLine, { caching: false, batch: false })).toBeCloseTo(10.5, 6);
      // Above 100K: 1000 * (120_000*0.5 + 1000*2.5)/1e6 = $62.50
      expect(costOnModel("claude-haiku-5-5", longLine, { caching: false, batch: false })).toBeCloseTo(62.5, 6);
      const r = analyseLine({ ...longLine, quality: "frontier" });
      expect(r.notes.some((n) => n.includes("100,000"))).toBe(true);
    });

    it("17. routing prefers same-provider targets and flags cross-provider routing", () => {
      const same = analyseLine({ ...base, modelId: "gpt-6.2-sol", quality: "good_enough" });
      expect(same.routingTargetName).toBe("GPT-6 Luna");
      expect(same.routingCrossProvider).toBeUndefined();

      // Mistral Small 4 / Ministral 3 are Tier 4 (> routingTargetMaxTier 3), so Mistral Large 4 must route cross-provider.
      const cross = analyseLine({ ...base, modelId: "mistral-large-4", quality: "good_enough", task: "code" });
      expect(cross.routingCrossProvider).toBe(true);
      expect(cross.notes.some((n) => n.includes("mixes two providers"))).toBe(true);
    });

    it("18. efficient high-spend setup flags isSelfServeEfficient while staying in 'high' band", () => {
      const r = analyseWorkload([{
        label: "Frontier prod",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 1_000_000,
        inputTokens: 2_000,
        outputTokens: 500,
        task: "agentic",
        quality: "frontier",
        prefixShare: 0,
        batchShare: 0,
      }]);
      expect(r.totals.current).toBeCloseTo(18_000, 6);
      expect(isSelfServeEfficient(r.totals)).toBe(true);
      expect(savingsBand(r.totals)).toBe("high");
    });

    it("19. money() formats zero, small, medium, thousands, sub-cent and negatives consistently", () => {
      expect(money(0)).toBe("$0");
      expect(money(0.004)).toBe("<$0.01");
      expect(money(9.5)).toBe("$9.50");
      expect(money(10)).toBe("$10");
      expect(money(2552)).toBe("$2,552");
      expect(money(-15)).toBe("-$15");
      expect(money(-4.2)).toBe("-$4.20");
    });

    it("20. prefix exactly at minCacheTokens is cached and one token below is not (one model per provider)", () => {
      const samples = ["gpt-6.2-sol", "claude-opus-5-5", "gemini-4-carbon", "mistral-large-4", "deepseek-v4-pro", "gpt-oss-120b"];
      for (const id of samples) {
        const m = getModel(id)!;
        const min = m.minCacheTokens!;
        const atMin: WorkloadLine = { ...base, modelId: id, inputTokens: min, prefixShare: 1, batchShare: 0 };
        const belowMin: WorkloadLine = { ...atMin, inputTokens: min - 1 };
        expect(costOnModel(id, atMin, { caching: true, batch: false })).toBeLessThan(
          costOnModel(id, atMin, { caching: false, batch: false }),
        );
        expect(costOnModel(id, belowMin, { caching: true, batch: false })).toBeCloseTo(
          costOnModel(id, belowMin, { caching: false, batch: false }),
          9,
        );
      }
      const assumedLine = analyseLine({ ...base, modelId: "deepseek-v4-pro", inputTokens: 500, prefixShare: 1, quality: "frontier" });
      expect(assumedLine.notes.some((n) => n.includes("assumed"))).toBe(true);
    });

    it("21. Gemini 4 Hydrogen eligibility and cost for good_enough chat at 1,800 vs 5,000 prefix tokens", () => {
      const shortChat: WorkloadLine = {
        label: "Support Chat 1800",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 450_000,
        inputTokens: 3_000,
        outputTokens: 500,
        task: "chat",
        quality: "good_enough",
        prefixShare: 0.6, // 1,800 tokens < 4,096
        batchShare: 0,
      };
      const rShort = analyseLine(shortChat);
      expect(costOnModel("gemini-4-hydrogen", shortChat, { caching: true, batch: false })).toBeCloseTo(
        costOnModel("gemini-4-hydrogen", shortChat, { caching: false, batch: false }),
        6,
      );
      expect(rShort.recommendedModelId).toBe("claude-sonnet-5-5");

      const longChat: WorkloadLine = { ...shortChat, label: "Support Chat 5000", inputTokens: 10_000, prefixShare: 0.5 }; // 5,000 >= 4,096
      const rLong = analyseLine(longChat);
      const hydroCached = costOnModel("gemini-4-hydrogen", longChat, { caching: true, batch: false });
      const hydroList = costOnModel("gemini-4-hydrogen", longChat, { caching: false, batch: false });
      expect(hydroCached).toBeLessThan(hydroList);
      expect(hydroCached).toBeCloseTo(5_551.875, 3);
      expect(rLong.recommendedModelId).toBe("gemini-4-hydrogen");
    });

    it("22. 'what would change this' note enforces materiality (>=5% and >=$25 vs real) and like-for-like (>=3%) checks", () => {
      // (a) 450k chat line (3,000/500, prefix 0.6 = 1,800 tokens, Opus 5.5 current):
      // Hydrogen ($2,174) beats real Sonnet ($2,408) by 9.7% / $234 >= $25 AND hypo Sonnet ($2,644) by 17.8% >= 3%.
      const shortChat: WorkloadLine = {
        label: "Support Chat",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 450_000,
        inputTokens: 3_000,
        outputTokens: 500,
        task: "chat",
        quality: "good_enough",
        prefixShare: 0.6,
        batchShare: 0,
      };
      const rShort = analyseLine(shortChat);
      const changeNotes = rShort.notes.filter((n) => n.includes("if the shared prefix reached"));
      expect(changeNotes).toHaveLength(1);
      expect(changeNotes[0]).toContain("Gemini 4 Hydrogen would cost about $2,174/month with caching and routing");
      expect(changeNotes[0]).toContain("versus about $2,644 for Claude Sonnet 5.5 (both priced at that longer prompt)");
      expect(changeNotes[0]).toContain("4,096 tokens");
      expect(changeNotes[0]).toContain("Yours is about 1,800");
      expect(changeNotes[0]).toContain("adding about 2,296 tokens");

      const rLong = analyseLine({ ...shortChat, inputTokens: 10_000, prefixShare: 0.5 });
      expect(rLong.notes.some((n) => n.includes("if the shared prefix reached"))).toBe(false);

      // (b) Vd_q7BFxG4Q support bot regression: Hydrogen ($130) vs real GPT-6.2 Sol ($133.79) is <5% and <$25/mo, so NO note appears.
      const supportBot = analyseLine({
        label: "Support bot",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        inputTokens: 2_000,
        outputTokens: 300,
        task: "chat",
        quality: "good_enough",
        prefixShare: 0.6,
        batchShare: 0,
      });
      expect(supportBot.notes.some((n) => n.includes("if the shared prefix reached"))).toBe(false);

      // And when candidate's hypothetical cost does NOT beat recommended by >=3% (e.g. Opus vs Carbon on cKJMGuq34Mg), no note appears.
      const noBeat = analyseLine({
        label: "Multi-agent system",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 750_000,
        inputTokens: 4_500,
        outputTokens: 1_500,
        task: "agentic",
        quality: "frontier",
        prefixShare: 0.5,
        batchShare: 0,
      });
      expect(noBeat.notes.some((n) => n.includes("if the shared prefix reached"))).toBe(false);
    });

    it("23. trade-off text compares against levered current cost, notes cache skips, and never fakes 'same monthly cost'", () => {
      const internalAgent = analyseLine({
        label: "Internal Agent",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 150_000,
        inputTokens: 6_000,
        outputTokens: 2_000,
        task: "agentic",
        quality: "frontier",
        prefixShare: 0.5,
        batchShare: 0,
      });
      const carbonRow = internalAgent.topOptions.find((o) => o.modelId === "gemini-4-carbon")!;
      const fableRow = internalAgent.topOptions.find((o) => o.modelId === "claude-fable-5-2")!;
      expect(carbonRow.tradeoff).toContain("costs $1,494/month more than keeping Claude Opus 5.5 with caching");
      expect(carbonRow.tradeoff).toContain("caching skipped");
      expect(fableRow.tradeoff).toContain("costs $8,025/month more than keeping Claude Opus 5.5 with caching");
      expect(carbonRow.tradeoff).not.toContain("same monthly cost");

      // Invariant: 'same monthly cost' only appears when displayed monthlyCost equals current row's displayed monthlyCost.
      for (const m of MODELS) {
        const res = analyseLine({ ...base, modelId: m.id, inputTokens: 6_000, prefixShare: 0.5 });
        const curOpt = res.topOptions.find((o) => o.isCurrent)!;
        for (const o of res.topOptions) {
          if (o.tradeoff.includes("same monthly cost")) {
            expect(money(o.monthlyCost)).toBe(money(curOpt.monthlyCost));
          }
        }
      }
    });
  });

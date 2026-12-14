import { describe, expect, it } from "vitest";
import { parseSavedForm } from "@/lib/form-storage";
import { LIMITS, formatWorkloadError, workloadSchema } from "@/lib/schema";

const validLine = {
  key: "l1",
  label: "Support bot",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40_000,
  inputTokens: 1_500,
  outputTokens: 300,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.4,
  batchShare: 0,
  inferred: ["prefixShare"],
};

describe("form storage and validation errors", () => {
  it("returns empty defaults for null, empty, or damaged JSON", () => {
    expect(parseSavedForm(null)).toEqual({ lines: [], description: "" });
    expect(parseSavedForm("{not json")).toEqual({ lines: [], description: "" });
    expect(parseSavedForm(JSON.stringify({ lines: "bad", description: 42 }))).toEqual({
      lines: [],
      description: "",
    });
  });

  it("drops lines with an unknown model while keeping valid siblings", () => {
    const raw = JSON.stringify({
      lines: [{ ...validLine, key: "bad", modelId: "gpt-retired-4o" }, validLine],
      description: "Saved prompt",
    });
    const parsed = parseSavedForm(raw);
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].modelId).toBe("gpt-6.2-sol");
    expect(parsed.description).toBe("Saved prompt");
  });

  it("preserves a half-typed line and defaults missing inferred arrays", () => {
    const { inferred: _omit, ...withoutInferred } = validLine;
    void _omit;
    const raw = JSON.stringify({
      lines: [{ ...withoutInferred, label: "", requestsPerMonth: 0, inputTokens: 0 }],
    });
    const parsed = parseSavedForm(raw);
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].requestsPerMonth).toBe(0);
    expect(parsed.lines[0].inferred).toEqual([]);
  });

  it("clamps restored lines to LIMITS.maxLines and drops bad share values", () => {
    const raw = JSON.stringify({
      lines: [
        { ...validLine, key: "bad-share", prefixShare: 1.5 },
        ...Array.from({ length: LIMITS.maxLines + 2 }, (_, i) => ({ ...validLine, key: `k${i}` })),
      ],
    });
    const parsed = parseSavedForm(raw);
    expect(parsed.lines).toHaveLength(LIMITS.maxLines);
    expect(parsed.lines.every((l) => l.prefixShare <= 1)).toBe(true);
  });

  it("formats validation errors with UI field labels instead of raw keys", () => {
    const { key: _k, inferred: _i, ...basePayload } = validLine;
    void _k;
    void _i;

    const reqRes = workloadSchema.safeParse({ lines: [{ ...basePayload, requestsPerMonth: 0 }] });
    expect(reqRes.success).toBe(false);
    if (!reqRes.success) {
      const msg = formatWorkloadError(reqRes.error);
      expect(msg).toContain("Requests per month");
      expect(msg).not.toContain("requestsPerMonth");
    }

    const inRes = workloadSchema.safeParse({ lines: [{ ...basePayload, inputTokens: 0 }] });
    expect(inRes.success).toBe(false);
    if (!inRes.success) {
      const msg = formatWorkloadError(inRes.error);
      expect(msg).toContain("Avg input tokens / request");
      expect(msg).not.toContain("inputTokens");
    }

    const emptyRes = workloadSchema.safeParse({ lines: [] });
    expect(emptyRes.success).toBe(false);
    if (!emptyRes.success) {
      expect(formatWorkloadError(emptyRes.error)).toContain("Workloads");
    }
  });
});


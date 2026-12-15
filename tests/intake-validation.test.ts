import { describe, expect, it } from "vitest";
import { DEFAULT_MODEL_ID, parseIntakeOutput } from "@/lib/intake";

const good = {
  label: "Support bot",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40000,
  inputTokens: 1500,
  outputTokens: 300,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.6,
  batchShare: 0,
  inferred: ["inputTokens", "outputTokens", "prefixShare"],
};

describe("LLM output validation", () => {
  it("accepts valid JSON, including when wrapped in code fences", () => {
    const out = parseIntakeOutput("```json\n" + JSON.stringify({ lines: [good] }) + "\n```");
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.lines[0].inferred).toContain("prefixShare");
  });

  it("rejects non-JSON text so the UI falls back to the manual form", () => {
    const out = parseIntakeOutput("Sure! Here is your workload: about 40k chats.");
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.code).toBe("invalid");
  });

  it("rejects an invalid enum value (task) instead of guessing", () => {
    const out = parseIntakeOutput(JSON.stringify({ lines: [{ ...good, task: "poetry" }] }));
    expect(out.ok).toBe(false);
  });

  it("rejects out-of-range numbers (share > 1, negative tokens)", () => {
    expect(parseIntakeOutput(JSON.stringify({ lines: [{ ...good, prefixShare: 1.7 }] })).ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ lines: [{ ...good, inputTokens: -5 }] })).ok).toBe(false);
  });

  it("keeps valid lines and drops invalid siblings with a warning", () => {
    const out = parseIntakeOutput(JSON.stringify({ lines: [good, { ...good, requestsPerMonth: "lots" }] }));
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.lines).toHaveLength(1);
      expect(out.warnings.join(" ")).toMatch(/dropped/);
    }
  });

  it("replaces an unknown model id with the default and marks it inferred", () => {
    const out = parseIntakeOutput(JSON.stringify({ lines: [{ ...good, modelId: "gpt-4-turbo-2019", inferred: [] }] }));
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.lines[0].modelId).toBe(DEFAULT_MODEL_ID);
      expect(out.lines[0].inferred).toContain("modelId");
    }
  });

  it("rejects an empty or missing lines array", () => {
    expect(parseIntakeOutput(JSON.stringify({ lines: [] })).ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ nothing: true })).ok).toBe(false);
  });

  it("strips 'label' from inferred so text names are never marked estimated", () => {
    const out = parseIntakeOutput(JSON.stringify({ lines: [{ ...good, inferred: ["label", "inputTokens"] }] }));
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.lines[0].inferred).not.toContain("label");
      expect(out.lines[0].inferred).toContain("inputTokens");
    }
  });
});

import { describe, expect, it } from "vitest";
import { DEFAULT_MODEL_ID, buildSystemPrompt, parseIntakeOutput } from "@/lib/intake";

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

  it("always adds inputTokens, outputTokens, prefixShare, and batchShare to inferred while keeping other model flags", () => {
    const outMinimal = parseIntakeOutput(JSON.stringify({ lines: [{ ...good, inferred: [] }] }));
    expect(outMinimal.ok).toBe(true);
    if (outMinimal.ok) {
      expect(outMinimal.lines[0].inferred).toEqual(["inputTokens", "outputTokens", "prefixShare", "batchShare"]);
      expect(outMinimal.lines[0].inferred).not.toContain("modelId");
      expect(outMinimal.lines[0].inferred).not.toContain("requestsPerMonth");
      expect(outMinimal.lines[0].inferred).not.toContain("task");
      expect(outMinimal.lines[0].inferred).not.toContain("quality");
    }

    const outWithModelFlags = parseIntakeOutput(
      JSON.stringify({ lines: [{ ...good, inferred: ["label", "quality", "task", "inputTokens"] }] }),
    );
    expect(outWithModelFlags.ok).toBe(true);
    if (outWithModelFlags.ok) {
      expect(outWithModelFlags.lines[0].inferred).toContain("quality");
      expect(outWithModelFlags.lines[0].inferred).toContain("task");
      expect(outWithModelFlags.lines[0].inferred).not.toContain("label");
      for (const f of ["inputTokens", "outputTokens", "prefixShare", "batchShare"] as const) {
        expect(outWithModelFlags.lines[0].inferred.filter((x) => x === f)).toHaveLength(1);
      }
    }
  });

  it("instructs strict batchShare, prefixShare, requestsPerMonth inference, and agentic task rules in the system prompt", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toMatch(/batchShare is 1 ONLY when the text says nightly, overnight, offline, async or batch; otherwise 0\./);
    expect(prompt).toMatch(/Unstated prefixShare is 0 unless the text mentions a long or shared system prompt/);
    expect(prompt).toMatch(/add "requestsPerMonth" to "inferred" whenever converting a daily, nightly, or weekly volume/);
    expect(prompt).toMatch(/Use agentic for multi-step agents, tool loops, or coding agents/);
  });
});

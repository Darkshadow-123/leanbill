import { describe, expect, it } from "vitest";
import { LIMITS, workloadSchema } from "@/lib/schema";

const line = {
  label: "Bot", modelId: "gpt-6.2-sol", requestsPerMonth: 1000, inputTokens: 500, outputTokens: 100,
  task: "chat", quality: "good_enough", prefixShare: 0.3, batchShare: 0,
};

describe("workload schema (form validation)", () => {
  it("accepts a valid workload", () => {
    expect(workloadSchema.safeParse({ lines: [line] }).success).toBe(true);
  });
  it("rejects an unknown model id", () => {
    expect(workloadSchema.safeParse({ lines: [{ ...line, modelId: "gpt-nope" }] }).success).toBe(false);
  });
  it("rejects shares outside 0 to 1", () => {
    expect(workloadSchema.safeParse({ lines: [{ ...line, prefixShare: 1.2 }] }).success).toBe(false);
    expect(workloadSchema.safeParse({ lines: [{ ...line, batchShare: -0.1 }] }).success).toBe(false);
  });
  it("rejects zero requests or zero input tokens", () => {
    expect(workloadSchema.safeParse({ lines: [{ ...line, requestsPerMonth: 0 }] }).success).toBe(false);
    expect(workloadSchema.safeParse({ lines: [{ ...line, inputTokens: 0 }] }).success).toBe(false);
  });
  it("rejects an empty workload and more than the maximum number of lines", () => {
    expect(workloadSchema.safeParse({ lines: [] }).success).toBe(false);
    expect(workloadSchema.safeParse({ lines: Array(LIMITS.maxLines + 1).fill(line) }).success).toBe(false);
  });
});


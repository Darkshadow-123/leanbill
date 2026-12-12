import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/models";
import { PROVIDERS } from "@/lib/types";

describe("model registry", () => {
  it("covers at least six providers, each with an official pricing URL", () => {
    expect(new Set(MODELS.map((m) => m.provider)).size).toBeGreaterThanOrEqual(6);
    for (const p of PROVIDERS) expect(MODELS.some((m) => m.provider === p)).toBe(true);
    for (const m of MODELS) expect(m.pricingUrl).toMatch(/^https:\/\//);
  });

  it("has sane prices in USD per 1M tokens (cache read <= input, batch <= list)", () => {
    for (const m of MODELS) {
      expect(m.list.input).toBeGreaterThan(0);
      expect(m.list.output).toBeGreaterThan(0);
      if (m.list.cacheRead !== undefined) expect(m.list.cacheRead).toBeLessThanOrEqual(m.list.input);
      if (m.batch) {
        expect(m.batch.input).toBeLessThanOrEqual(m.list.input);
        expect(m.batch.output).toBeLessThanOrEqual(m.list.output);
      }
    }
  });
});

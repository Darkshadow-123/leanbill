import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/models";
import { PROVIDERS } from "@/lib/types";
import { worstCaseMicroUsd, dailyCapMicroUsd } from "@/lib/spend-cap";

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

  it("sets a positive minCacheTokens and source on every model with cacheRead and keeps longContext >= base rates", () => {
    for (const m of MODELS) {
      if (m.list.cacheRead !== undefined) {
        expect(m.minCacheTokens).toBeDefined();
        expect(m.minCacheTokens!).toBeGreaterThan(0);
        expect(m.minCacheTokensSource).toMatch(/^https:\/\//);
      }
      if (m.longContext) {
        expect(m.longContext.aboveInputTokens).toBeGreaterThan(0);
        expect(m.longContext.list.input).toBeGreaterThanOrEqual(m.list.input);
        expect(m.longContext.list.output).toBeGreaterThanOrEqual(m.list.output);
        if (m.longContext.batch && m.batch) {
          expect(m.longContext.batch.input).toBeGreaterThanOrEqual(m.batch.input);
          expect(m.longContext.batch.output).toBeGreaterThanOrEqual(m.batch.output);
        }
      }
    }
  });
});

describe("spend cap", () => {
  it("a single worst-case call costs well under a cent, and the cap stays under $5", () => {
    expect(worstCaseMicroUsd()).toBeLessThan(10_000); // < $0.01
    expect(dailyCapMicroUsd()).toBeLessThanOrEqual(4_500_000); // never above $4.50
  });
});

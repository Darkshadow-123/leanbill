import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { analyseWorkload } from "@/lib/engine";
import { LeverChart } from "@/app/components/LeverChart";
import type { WorkloadLine } from "@/lib/types";

const line = (over: Partial<WorkloadLine>): WorkloadLine => ({
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  inputTokens: 2000,
  outputTokens: 400,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.6,
  batchShare: 0,
  ...over,
});

// Mock only the data layer; everything else (engine, messaging, components) is real.
let current: { lines: WorkloadLine[] } = { lines: [line({})] };
vi.mock("@/lib/db", () => ({
  getReport: async (id: string) =>
    id === "missing000" ? null : { id, workload: current, result: analyseWorkload(current.lines), createdAt: "now" },
}));

async function render(lines: WorkloadLine[]) {
  current = { lines };
  const { default: Page } = await import("@/app/r/[id]/page");
  const el = await Page({ params: Promise.resolve({ id: "abcdefghij" }) });
  return renderToStaticMarkup(el);
}

describe("results page", () => {
    it("renders headline numbers, line breakdown, top options, certainty note, and the lever chart", async () => {
      const html = await render([line({})]);
      expect(html).toContain("Spend today");
      expect(html).toContain("Annual savings");
      expect(html).toContain("Monthly (before routing)");
      expect(html).toContain("Savings in this table compare against keeping your current model with the same caching and batch savings.");
      expect(html).toContain("Estimated. This assumes your quality tier holds on every request.");
      expect(html).toContain("Monthly savings by lever");
      expect(html).toContain("switch model");
      expect(html).not.toContain("downgrade");
      expect(html).toContain("automatic prompt caching");
      expect(html).toContain("40,000 requests/month");
      expect(html).toContain("2,000 input / 400 output tokens");
      expect(html).toContain("Totals use unrounded figures.");
    });

      it("promotes Meterline for savings over $1,000/month without claiming gateway routing extra or pre-ticking consent", async () => {
        const html = await render([line({ requestsPerMonth: 2_000_000 })]);
        expect(html).toContain("with Meterline");
        expect(html).toContain("book a call");
        expect(html).not.toMatch(/type="checkbox"[^>]*\bchecked\b/);
        expect(html).not.toContain("routing gateway sends each request");
      });

      it("shows honest wording for an efficient $18,000/month frontier Opus setup", async () => {
        const html = await render([
          line({
            modelId: "claude-opus-5-5",
            task: "agentic",
            quality: "frontier",
            requestsPerMonth: 1_000_000,
            inputTokens: 2_000,
            outputTokens: 500,
            prefixShare: 0,
            batchShare: 0,
          }),
        ]);
        expect(html).toContain("already efficient");
        expect(html).not.toContain("save $0");
        expect(html).toContain("20% off list price");
        expect(html).toContain("Keep Claude Opus 5.5");
      });

      it("is honest for tiny setups: no sales push, offers price-drop alerts", async () => {
        const html = await render([
          line({ modelId: "ministral-3-3b", task: "extraction", quality: "cheapest", requestsPerMonth: 500, inputTokens: 200, outputTokens: 20, prefixShare: 0 }),
        ]);
        expect(html).toContain("already lean");
        expect(html).toContain("Tell me when prices drop");
        expect(html).not.toContain("book a call");
      });

      it("renders exactly one lead form across high, medium, low, and efficient bands", async () => {
        const cases: WorkloadLine[][] = [
          // high
          [line({ requestsPerMonth: 2_000_000 })],
          // medium
          [line({ requestsPerMonth: 5_000 })],
          // low
          [line({ modelId: "ministral-3-3b", task: "extraction", quality: "cheapest", requestsPerMonth: 500, inputTokens: 200, outputTokens: 20, prefixShare: 0 })],
          // efficient (non-high)
          [line({ modelId: "claude-opus-5-5", task: "agentic", quality: "frontier", requestsPerMonth: 50_000, inputTokens: 1_000, outputTokens: 100, prefixShare: 0 })],
        ];
        for (const c of cases) {
          const html = await render(c);
          const emailInputs = html.match(/id="[^"]*lead-email"/g) ?? [];
          expect(emailInputs).toHaveLength(1);
        }
      });

      it("renders 'not applied' in LeverChart when levers have zero savings", () => {
        const html = renderToStaticMarkup(
          <LeverChart byLever={{ downgrade: 0, caching: 50, batch: 0, routing: 0, committed: 100 }} />,
        );
        expect(html).toContain("not applied");
        expect(html).not.toContain("$0.000");
      });

      it("keeps PII out of the report entirely (stored result and public page contain no email/company)", async () => {
        const lines = [line({})];
        expect(JSON.stringify(analyseWorkload(lines))).not.toMatch(/email|company/i);
        const html = await render(lines);
        expect(html).not.toMatch(/value="[^"]*@/);
      });

      it("renders valid PNG share cards across high, efficient, low, and missing reports", async () => {
        const { default: ogImage, contentType } = await import("@/app/r/[id]/opengraph-image");
        expect(contentType).toBe("image/png");

        const samples: Array<{ id: string; lines: WorkloadLine[] }> = [
          { id: "abcdefghij", lines: [line({ requestsPerMonth: 2_000_000 })] },
          {
            id: "abcdefghij",
            lines: [
              line({
                modelId: "claude-opus-5-5",
                task: "agentic",
                quality: "frontier",
                requestsPerMonth: 1_000_000,
                inputTokens: 2_000,
                outputTokens: 500,
                prefixShare: 0,
              }),
            ],
          },
          {
            id: "abcdefghij",
            lines: [
              line({
                modelId: "ministral-3-3b",
                task: "extraction",
                quality: "cheapest",
                requestsPerMonth: 500,
                inputTokens: 200,
                outputTokens: 20,
                prefixShare: 0,
              }),
            ],
          },
          { id: "missing000", lines: [line({})] },
        ];

        for (const s of samples) {
          current = { lines: s.lines };
          const res = await ogImage({ params: Promise.resolve({ id: s.id }) });
          expect(res.headers.get("content-type")).toBe("image/png");
          const bytes = Buffer.from(await res.arrayBuffer());
          expect(bytes.subarray(0, 4).toString("hex")).toBe("89504e47");
          expect(bytes.length).toBeGreaterThan(10_000);
        }
      });
    });

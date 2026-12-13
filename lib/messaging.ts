import type { ReportResult } from "./engine";
import { ASSUMPTIONS } from "./engine";

/**
 * Which story the results page tells. Deterministic and honest:
 *  - high:      >= $1,000/month in total potential savings -> lead with Meterline.
 *  - low:       <  $50/month -> say so; offer a price-drop alert instead of a sales push.
 *  - efficient: self-serve levers save < 5% -> "you're already efficient".
 *  - medium:    everything in between.
 */
export type SavingsBand = "high" | "medium" | "low" | "efficient";

export const HIGH_SAVINGS_THRESHOLD = 1000;
export const LOW_SAVINGS_THRESHOLD = 50;

export function isSelfServeEfficient(totals: ReportResult["totals"]): boolean {
  return totals.current > 0 && totals.selfServeSavings / totals.current < ASSUMPTIONS.efficientThreshold;
}

export function savingsBand(totals: ReportResult["totals"]): SavingsBand {
  if (totals.totalSavings >= HIGH_SAVINGS_THRESHOLD) return "high";
  if (totals.totalSavings < LOW_SAVINGS_THRESHOLD) return "low";
  return isSelfServeEfficient(totals) ? "efficient" : "medium";
}

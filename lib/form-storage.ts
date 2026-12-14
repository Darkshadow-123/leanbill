import { z } from "zod";
import { getModel } from "./models";
import { LIMITS, WORKLOAD_FIELDS } from "./schema";
import { QUALITY_REQS, TASK_TYPES } from "./types";

// Lenient on number ranges, so a half-typed form survives a reload.
const savedLine = z.object({
  key: z.string(),
  label: z.string(),
  modelId: z.string().refine((id) => getModel(id) !== undefined),
  requestsPerMonth: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  prefixShare: z.number().min(0).max(1),
  batchShare: z.number().min(0).max(1),
  inferred: z.array(z.enum(WORKLOAD_FIELDS)).default([]),
});

export function parseSavedForm(raw: string | null) {
  try {
    const data = JSON.parse(raw ?? "null") as { lines?: unknown; description?: unknown } | null;
    const saved: unknown[] = Array.isArray(data?.lines) ? data.lines : [];
    const lines = saved.flatMap((l) => {
      const r = savedLine.safeParse(l);
      return r.success ? [r.data] : [];
    });
    return {
      lines: lines.slice(0, LIMITS.maxLines),
      description: typeof data?.description === "string" ? data.description : "",
    };
  } catch {
    return { lines: [], description: "" };
  }
}


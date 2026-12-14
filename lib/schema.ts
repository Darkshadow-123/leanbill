import { z } from "zod";
import { getModel } from "./models";
import { QUALITY_REQS, TASK_TYPES } from "./types";

/** Hard input limits. They also bound the engine's work and the stored JSON size. */
export const LIMITS = {
  maxLines: 8,
  maxLabel: 60,
  maxRequests: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 200_000,
  maxDescriptionChars: 1200,
} as const;

const share = z.number().min(0).max(1);

export const workloadLineSchema = z.object({
  label: z.string().trim().min(1).max(LIMITS.maxLabel),
  modelId: z.string().refine((id) => getModel(id) !== undefined, "Unknown model"),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequests),
  inputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  outputTokens: z.number().int().min(0).max(LIMITS.maxOutputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  prefixShare: share,
  batchShare: share,
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(LIMITS.maxLines),
});

/** What the intake LLM is allowed to return. Validated again in code, never trusted. */
export const WORKLOAD_FIELDS = [
  "label", "modelId", "requestsPerMonth", "inputTokens", "outputTokens",
  "task", "quality", "prefixShare", "batchShare",
] as const;

export const WORKLOAD_FIELD_LABELS: Record<(typeof WORKLOAD_FIELDS)[number], string> = {
  label: "Name",
  modelId: "Model you use today",
  requestsPerMonth: "Requests per month",
  inputTokens: "Avg input tokens / request",
  outputTokens: "Avg output tokens / request",
  task: "Task",
  quality: "Quality needed",
  prefixShare: "Repeated prefix, % of input",
  batchShare: "Can wait 24h, % of requests",
};

/** Format the first workload validation issue with human-readable form field labels. */
export function formatWorkloadError(error: z.ZodError): string {
  const issue = error.issues[0];
  const lineNo = typeof issue.path[1] === "number" ? ` (workload ${issue.path[1] + 1})` : "";
  const rawField = String(issue.path[2] ?? issue.path[0] ?? "");
  const label =
    rawField === "lines"
      ? "Workloads"
      : (WORKLOAD_FIELD_LABELS[rawField as (typeof WORKLOAD_FIELDS)[number]] ?? rawField);
  return `Check your inputs${lineNo}: ${label} ${issue.message.toLowerCase()}.`;
}

export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(LIMITS.maxLabel),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequests),
  inputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  outputTokens: z.number().int().min(0).max(LIMITS.maxOutputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  prefixShare: share,
  batchShare: share,
  inferred: z.array(z.enum(WORKLOAD_FIELDS)).max(WORKLOAD_FIELDS.length),
});

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(LIMITS.maxLines),
});

export const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9_-]{8,16}$/),
  email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  spendBand: z.enum(["", "<1k", "1k-10k", "10k-50k", "50k+"]).optional().default(""),
  kind: z.enum(["report", "price_alert", "call"]).default("report"),
  /** Honeypot: real users never see or fill this; bots usually do. Checked in the route, not here,
   *  so a bot gets a fake success instead of a validation error that teaches it anything. */
  website: z.string().max(200).optional().default(""),
});

export const intakeRequestSchema = z.object({
  description: z.string().trim().min(10).max(LIMITS.maxDescriptionChars),
});

export type WorkloadInput = z.infer<typeof workloadSchema>;
export type LeadInput = z.infer<typeof leadSchema>;

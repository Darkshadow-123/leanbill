/** Shared domain types. Kept free of runtime imports so client and server can both use them. */

export const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_LABEL: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

export const TASK_TYPES = ["chat", "extraction", "summarisation", "code", "rag", "agentic"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABEL: Record<TaskType, string> = {
  chat: "Chat",
  extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityReq = (typeof QUALITY_REQS)[number];

export const QUALITY_LABEL: Record<QualityReq, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** 1 = frontier, 2 = strong, 3 = capable, 4 = light. Lower number = higher quality. */
export type Tier = 1 | 2 | 3 | 4;

export type ModelClass = "flagship" | "mid" | "small";

/** One workload line as the engine sees it. Shares are fractions in [0, 1]. */
export interface WorkloadLine {
  label: string;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: QualityReq;
  prefixShare: number;
  batchShare: number;
}

/** A line coming out of the intake LLM: same as above plus which fields were guessed. */
export interface IntakeLine extends WorkloadLine {
  inferred: Array<keyof WorkloadLine>;
}

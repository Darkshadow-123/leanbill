import type { ModelClass, Provider, Tier } from "./types";

/**
 * MODEL REGISTRY
 * --------------
 * Every number here was read from the provider's OFFICIAL pricing page on
 * `CHECKED` and is mirrored, with URLs, in PRICING_SOURCES.md.
 * All prices are USD per 1,000,000 tokens (the unit providers publish - never per-1k).
 *
 * TIERS ARE CONSERVATIVE: Tier 2 is reserved for mid-tier models whose provider
 * documents them as production-grade for coding/agents. Open-weight and third-party
 * models sit at Tier 3 until an independent benchmark we have verified says otherwise.
 *
 * Prices change often. When you update one, update PRICING_SOURCES.md and bump
 * ENGINE_VERSION so old shared reports are clearly tied to the prices they used.
 */
export const CHECKED = "2026-12-12";
export const ENGINE_VERSION = "2026-12-12.1";

export interface RateCard {
  input: number;
  output: number;
  /** Price for input tokens served from the prompt cache. Omitted = no cache discount. */
  cacheRead?: number;
  /** Price for writing a prefix into the cache. Omitted = writes are billed at normal input. */
  cacheWrite?: number;
}

export interface ModelInfo {
  id: string;
  provider: Provider;
  name: string;
  cls: ModelClass;
  /** Overall quality tier (1 frontier ... 4 light). Judgment, see MODEL_TIERS.md. */
  baseTier: Tier;
  /** Standard (synchronous, list) rates. */
  list: RateCard;
  /** Batch / async rates. Omitted = provider has no batch pricing we could verify. */
  batch?: RateCard & {
    /** Some providers do not let batch and cache discounts combine (e.g. Groq). */
    stacksWithCache: boolean;
  };
  /** 'automatic' = the provider caches repeated prefixes for you; 'explicit' = you opt in. */
  cacheMode?: "automatic" | "explicit";
  pricingUrl: string;
  /** Doc used to justify the tier placement. */
  tierUrl: string;
  note?: string;
}

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ = "https://console.groq.com/docs/models";

export const MODELS: ModelInfo[] = [
  // ---------------------------------------------------------------- OpenAI
  {
    id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", cls: "flagship", baseTier: 1,
    list: { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10 }, // cacheWrite = 30-minute write price
    batch: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, stacksWithCache: true },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: "Short-context (<=272K) rates. Cache write uses the 30-minute write price.",
  },
  {
    id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", cls: "mid", baseTier: 2,
    list: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25, stacksWithCache: true },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: "Short-context (<=272K) rates.",
  },
  {
    id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", cls: "small", baseTier: 3,
    list: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625, stacksWithCache: true },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: "Short-context (<=272K) rates.",
  },
  // ------------------------------------------------------------- Anthropic
  {
    id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", cls: "flagship", baseTier: 1,
    list: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }, // cacheWrite = 5-minute write (1.25x)
    batch: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, stacksWithCache: true },
    cacheMode: "explicit",
    pricingUrl: "https://platform.claude.com/docs/models/opus-5-5/overview", tierUrl: "https://platform.claude.com/docs/models/opus-5-5/overview",
    note: "Cache read is 0.05x base on Opus 5.5. Batch = 50% and stacks with caching per Anthropic docs.",
  },
  {
    id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", cls: "mid", baseTier: 2,
    list: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25, stacksWithCache: true },
    cacheMode: "explicit",
    pricingUrl: ANTHROPIC, tierUrl: "https://www.claude.com/platform",
    note: "Cache read price was halved to $0.10 per Anthropic's changelog.",
  },
  {
    id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", cls: "small", baseTier: 3,
    list: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625, stacksWithCache: true },
    cacheMode: "explicit",
    pricingUrl: "https://anthropic.com/claude-haiku-5-5", tierUrl: "https://platform.claude.com/docs/en/models/haiku-5-5/overview",
    note: "Prompts up to 100K tokens; longer prompts cost 5x more.",
  },
  // ---------------------------------------------------------------- Google
  {
    id: "gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", cls: "flagship", baseTier: 1,
    list: { input: 4, output: 20, cacheRead: 0.2 },
    batch: { input: 2, output: 10, cacheRead: 0.1, stacksWithCache: true },
    cacheMode: "automatic",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: "Implicit caching only. From 2027-01-12 cache writes cost 1.25x input (Google notice).",
  },
  {
    id: "gemini-4-hydrogen", provider: "google", name: "Gemini 4 Hydrogen", cls: "mid", baseTier: 2,
    list: { input: 1.5, output: 7.5, cacheRead: 0.075 },
    batch: { input: 0.75, output: 3.75, cacheRead: 0.0375, stacksWithCache: true },
    cacheMode: "automatic",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: "Implicit caching only. From 2027-01-12 cache writes cost 1.25x input (Google notice).",
  },
  {
    id: "gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", cls: "small", baseTier: 3,
    list: { input: 0.3, output: 2.5, cacheRead: 0.03 },
    batch: { input: 0.15, output: 1.25, cacheRead: 0.015, stacksWithCache: true },
    cacheMode: "explicit",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: "Explicit caching also bills $1.00 per 1M tokens per hour of storage; not modelled here.",
  },
  // --------------------------------------------------------------- Mistral
  {
    id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", cls: "flagship", baseTier: 3,
    list: { input: 0.7, output: 2.1, cacheRead: 0.07 },
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: "Mistral's docs list a Batch tab, but we could not extract the discount, so batch is not applied.",
  },
  {
    id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", cls: "mid", baseTier: 4,
    list: { input: 0.15, output: 0.6 },
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: "No cached-input price listed on the current page.",
  },
  {
    id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", cls: "small", baseTier: 4,
    list: { input: 0.1, output: 0.1 },
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: "No cached-input price listed on the current page.",
  },
  // -------------------------------------------------------------- DeepSeek
  {
    id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", cls: "flagship", baseTier: 3,
    list: { input: 1.32, output: 3.96, cacheRead: 0.044 },
    cacheMode: "automatic",
    pricingUrl: DEEPSEEK, tierUrl: DEEPSEEK,
    note: "PEAK-hour rates (conservative). Off-peak is half price. DeepSeek publishes only two models.",
  },
  {
    id: "deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", cls: "small", baseTier: 3,
    list: { input: 0.3, output: 1.2, cacheRead: 0.006 },
    cacheMode: "automatic",
    pricingUrl: DEEPSEEK, tierUrl: DEEPSEEK,
    note: "PEAK-hour rates (conservative). Off-peak is half price.",
  },
  // ------------------------------------------------- Groq (open-weight host)
  {
    id: "gpt-oss-120b", provider: "groq", name: "GPT-OSS 120B (Groq)", cls: "flagship", baseTier: 3,
    list: { input: 0.15, output: 0.6, cacheRead: 0.075 },
    batch: { input: 0.075, output: 0.3, stacksWithCache: false },
    cacheMode: "automatic",
    pricingUrl: GROQ, tierUrl: "https://console.groq.com/docs/models",
    note: "Groq retired its Llama models; gpt-oss is its open-weight line. Batch (50%) does NOT stack with cache.",
  },
  {
    id: "gpt-oss-20b", provider: "groq", name: "GPT-OSS 20B (Groq)", cls: "small", baseTier: 4,
    list: { input: 0.075, output: 0.3, cacheRead: 0.0375 },
    batch: { input: 0.0375, output: 0.15, stacksWithCache: false },
    cacheMode: "automatic",
    pricingUrl: GROQ, tierUrl: "https://console.groq.com/docs/models",
    note: "Batch (50%) does NOT stack with cache.",
  },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelInfo | undefined {
  return BY_ID.get(id);
}

export function modelsByProvider(): Record<Provider, ModelInfo[]> {
  const out = {} as Record<Provider, ModelInfo[]>;
  for (const m of MODELS) (out[m.provider] ??= []).push(m);
  return out;
}

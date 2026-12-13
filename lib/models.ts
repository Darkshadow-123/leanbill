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
export const CHECKED = "2026-12-13";
export const ENGINE_VERSION = "2026-12-13.2";

export interface RateCard {
  input: number;
  output: number;
  /** Price for input tokens served from the prompt cache. Omitted = no cache discount. */
  cacheRead?: number;
  /** Price for writing a prefix into the cache. Omitted = writes are billed at normal input. */
  cacheWrite?: number;
}

export interface LongContextCard {
  /** Prompts strictly above this input token count use these rates instead of base rates. */
  aboveInputTokens: number;
  list: RateCard;
  batch?: RateCard & { stacksWithCache: boolean };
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
  /** Minimum prefix length in tokens before prompt caching applies. */
  minCacheTokens?: number;
  /** Official documentation URL for `minCacheTokens`. */
  minCacheTokensSource?: string;
  /** True when official docs do not publish a per-model floor and a conservative assumption is used. */
  minCacheTokensAssumed?: boolean;
  /** Trailing input tokens re-processed at standard input rate on multi-turn/agentic requests (e.g. Gemini 4 2,050). */
  uncachedTailTokens?: number;
  /** Higher rates for prompts exceeding `aboveInputTokens`, when the provider publishes them. */
  longContext?: LongContextCard;
  /** 'automatic' = the provider caches repeated prefixes for you; 'explicit' = you opt in. */
  cacheMode?: "automatic" | "explicit";
  pricingUrl: string;
  /** Doc used to justify the tier placement. */
  tierUrl: string;
  note?: string;
}

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const OPENAI_CACHE = "https://developers.openai.com/api/docs/guides/prompt-caching";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const ANTHROPIC_CACHE = "https://platform.claude.com/docs/en/build-with-claude/prompt-caching";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const GOOGLE_CACHE = "https://ai.google.dev/gemini-api/docs/caching";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const MISTRAL_CACHE = "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const DEEPSEEK_CACHE = "https://api-docs.deepseek.com/guides/kv_cache";
const GROQ = "https://console.groq.com/docs/models";
const GROQ_CACHE = "https://console.groq.com/docs/prompt-caching";

export const MODELS: ModelInfo[] = [
  // ---------------------------------------------------------------- OpenAI
  {
    id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", cls: "flagship", baseTier: 1,
    list: { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10 }, // cacheWrite = 30-minute write price
    batch: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, stacksWithCache: true },
    minCacheTokens: 1024,
    minCacheTokensSource: OPENAI_CACHE,
    cacheMode: "automatic",
    longContext: {
      aboveInputTokens: 272_000,
      list: { input: 16, output: 60, cacheRead: 0.8, cacheWrite: 20 },
      batch: { input: 8, output: 30, cacheRead: 0.4, cacheWrite: 10, stacksWithCache: true },
    },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: `Short-context (<=272K) and >272K rates verified; automatic caching with 1,024-token minimum (${OPENAI_CACHE}).`,
  },
  {
    id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", cls: "mid", baseTier: 2,
    list: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25, stacksWithCache: true },
    minCacheTokens: 1024,
    minCacheTokensSource: OPENAI_CACHE,
    cacheMode: "automatic",
    longContext: {
      aboveInputTokens: 272_000,
      list: { input: 4, output: 15, cacheRead: 0.2, cacheWrite: 5 },
      batch: { input: 2, output: 7.5, cacheRead: 0.1, cacheWrite: 2.5, stacksWithCache: true },
    },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: `Short-context (<=272K) and >272K rates verified; automatic caching with 1,024-token minimum (${OPENAI_CACHE}).`,
  },
  {
    id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", cls: "small", baseTier: 3,
    list: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625, stacksWithCache: true },
    minCacheTokens: 1024,
    minCacheTokensSource: OPENAI_CACHE,
    cacheMode: "automatic",
    longContext: {
      aboveInputTokens: 272_000,
      list: { input: 0.2, output: 0.75, cacheRead: 0.02, cacheWrite: 0.25 },
      batch: { input: 0.1, output: 0.375, cacheRead: 0.01, cacheWrite: 0.125, stacksWithCache: true },
    },
    pricingUrl: OPENAI, tierUrl: OPENAI,
    note: `Short-context (<=272K) and >272K rates verified; automatic caching with 1,024-token minimum (${OPENAI_CACHE}).`,
  },
  // ------------------------------------------------------------- Anthropic
  {
    id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", cls: "flagship", baseTier: 1,
    list: { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 }, // 5m write 1.25x, read 0.025x
    batch: { input: 4, output: 20, cacheRead: 0.1, cacheWrite: 5, stacksWithCache: true },
    minCacheTokens: 512,
    minCacheTokensSource: ANTHROPIC_CACHE,
    cacheMode: "explicit",
    pricingUrl: ANTHROPIC, tierUrl: "https://platform.claude.com/docs/en/models/fable-5-2/overview",
    note: `Generally available on Claude API; cache read is 0.025x, 512-token cache minimum (${ANTHROPIC_CACHE}).`,
  },
  {
    id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", cls: "flagship", baseTier: 1,
    list: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }, // cacheWrite = 5-minute write (1.25x)
    batch: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, stacksWithCache: true },
    minCacheTokens: 512,
    minCacheTokensSource: ANTHROPIC_CACHE,
    cacheMode: "explicit",
    pricingUrl: ANTHROPIC, tierUrl: "https://platform.claude.com/docs/en/models/opus-5-5/overview",
    note: `Cache read is 0.05x base on Opus 5.5; 512-token cache minimum (${ANTHROPIC_CACHE}).`,
  },
  {
    id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", cls: "mid", baseTier: 2,
    list: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25, stacksWithCache: true },
    minCacheTokens: 512,
    minCacheTokensSource: ANTHROPIC_CACHE,
    cacheMode: "explicit",
    pricingUrl: ANTHROPIC, tierUrl: "https://www.claude.com/platform",
    note: `Cache read is 0.05x ($0.10); 512-token cache minimum (${ANTHROPIC_CACHE}).`,
  },
  {
    id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", cls: "small", baseTier: 3,
    list: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625, stacksWithCache: true },
    minCacheTokens: 512,
    minCacheTokensSource: ANTHROPIC_CACHE,
    longContext: {
      aboveInputTokens: 100_000,
      list: { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite: 0.625 },
      batch: { input: 0.25, output: 1.25, cacheRead: 0.025, cacheWrite: 0.3125, stacksWithCache: true },
    },
    cacheMode: "explicit",
    pricingUrl: ANTHROPIC, tierUrl: "https://platform.claude.com/docs/en/models/haiku-5-5/overview",
    note: `Prompts >100K tokens pay 5x ($0.50/$2.50 list, $0.25/$1.25 batch); 512-token cache minimum (${ANTHROPIC_CACHE}).`,
  },
  // ---------------------------------------------------------------- Google
  {
    id: "gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", cls: "flagship", baseTier: 1,
    list: { input: 4, output: 20, cacheRead: 0.2 },
    batch: { input: 2, output: 10, cacheRead: 0.1, stacksWithCache: true },
    minCacheTokens: 4096,
    minCacheTokensSource: GOOGLE_CACHE,
    uncachedTailTokens: 2050,
    cacheMode: "automatic",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: `Implicit caching only (4,096-token floor and 2,050-token uncached trailing window per https://aistudio.google.com/docs/caching). From 2027-01-12 cache writes cost 1.25x input.`,
  },
  {
    id: "gemini-4-hydrogen", provider: "google", name: "Gemini 4 Hydrogen", cls: "mid", baseTier: 2,
    list: { input: 1.5, output: 7.5, cacheRead: 0.075 },
    batch: { input: 0.75, output: 3.75, cacheRead: 0.0375, stacksWithCache: true },
    minCacheTokens: 4096,
    minCacheTokensSource: GOOGLE_CACHE,
    uncachedTailTokens: 2050,
    cacheMode: "automatic",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: `Implicit caching only (4,096-token floor and 2,050-token uncached trailing window per https://aistudio.google.com/docs/caching). From 2027-01-12 cache writes cost 1.25x input.`,
  },
  {
    id: "gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", cls: "small", baseTier: 3,
    list: { input: 0.3, output: 2.5, cacheRead: 0.03 },
    batch: { input: 0.15, output: 1.25, cacheRead: 0.015, stacksWithCache: true },
    minCacheTokens: 4096,
    minCacheTokensSource: GOOGLE_CACHE,
    cacheMode: "explicit",
    pricingUrl: GOOGLE, tierUrl: GOOGLE,
    note: `4,096-token cache floor (${GOOGLE_CACHE}); explicit storage fee ($1/1M tok/hr) not modelled.`,
  },
  // --------------------------------------------------------------- Mistral
  {
    id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", cls: "flagship", baseTier: 3,
    list: { input: 0.7, output: 2.1, cacheRead: 0.07 },
    batch: { input: 0.35, output: 1.05, stacksWithCache: false },
    minCacheTokens: 64,
    minCacheTokensSource: MISTRAL_CACHE,
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: `64-token cache block minimum (${MISTRAL_CACHE}); 50% batch discount per docs.mistral.ai/inference/batch-processing (stacksWithCache=false conservative).`,
  },
  {
    id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", cls: "small", baseTier: 4,
    list: { input: 0.15, output: 0.6 },
    batch: { input: 0.075, output: 0.3, stacksWithCache: false },
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: "No cached-input price listed; 50% batch discount per docs.mistral.ai/inference/batch-processing.",
  },
  {
    id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", cls: "small", baseTier: 4,
    list: { input: 0.1, output: 0.1 },
    batch: { input: 0.05, output: 0.05, stacksWithCache: false },
    pricingUrl: MISTRAL, tierUrl: MISTRAL,
    note: "No cached-input price listed; 50% batch discount per docs.mistral.ai/inference/batch-processing.",
  },
  // -------------------------------------------------------------- DeepSeek
  {
    id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", cls: "flagship", baseTier: 3,
    list: { input: 1.32, output: 3.96, cacheRead: 0.044 },
    minCacheTokens: 1024,
    minCacheTokensSource: DEEPSEEK_CACHE,
    minCacheTokensAssumed: true,
    cacheMode: "automatic",
    pricingUrl: DEEPSEEK, tierUrl: DEEPSEEK,
    note: "PEAK-hour rates (off-peak is half). minCacheTokens=1024 assumed (kv_cache doc specifies fixed intervals without a numeric minimum).",
  },
  {
    id: "deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", cls: "small", baseTier: 3,
    list: { input: 0.3, output: 1.2, cacheRead: 0.006 },
    minCacheTokens: 1024,
    minCacheTokensSource: DEEPSEEK_CACHE,
    minCacheTokensAssumed: true,
    cacheMode: "automatic",
    pricingUrl: DEEPSEEK, tierUrl: DEEPSEEK,
    note: "PEAK-hour rates (off-peak is half). minCacheTokens=1024 assumed.",
  },
  // ------------------------------------------------- Groq (open-weight host)
  {
    id: "gpt-oss-120b", provider: "groq", name: "GPT-OSS 120B (Groq)", cls: "flagship", baseTier: 3,
    list: { input: 0.33, output: 0.71, cacheRead: 0.165 },
    batch: { input: 0.165, output: 0.355, stacksWithCache: false },
    minCacheTokens: 1024,
    minCacheTokensSource: GROQ_CACHE,
    minCacheTokensAssumed: true,
    cacheMode: "automatic",
    pricingUrl: GROQ, tierUrl: GROQ,
    note: "Llama models are Enterprise/Contact Sales. Batch (50%) does NOT stack with cache (console.groq.com/docs/batch). minCacheTokens=1024 assumed (upper bound of Groq's 128-1024 range).",
  },
  {
    id: "gpt-oss-20b", provider: "groq", name: "GPT-OSS 20B (Groq)", cls: "small", baseTier: 4,
    list: { input: 0.17, output: 0.36, cacheRead: 0.085 },
    batch: { input: 0.085, output: 0.18, stacksWithCache: false },
    minCacheTokens: 1024,
    minCacheTokensSource: GROQ_CACHE,
    minCacheTokensAssumed: true,
    cacheMode: "automatic",
    pricingUrl: GROQ, tierUrl: GROQ,
    note: "Batch (50%) does NOT stack with cache (console.groq.com/docs/batch). minCacheTokens=1024 assumed (upper bound of Groq's 128-1024 range).",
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

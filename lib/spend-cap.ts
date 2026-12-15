import { getRedis } from "./redis";

/**
 * HARD DAILY SPEND CAP FOR THE LLM KEY
 * ====================================
 * Goal: no visitor (or crowd of visitors) can make us spend more than the cap per UTC day.
 *
 * How: before every LLM call we RESERVE its worst-case cost in Redis with one
 * atomic Lua script (check + increment in a single step, same idea as Ledger's
 * check-and-increment). If the reservation would cross the cap we refuse and the
 * UI falls back to the manual form. After the call we RECONCILE: release the
 * unused part of the reservation using the real token usage.
 *
 * Costs are tracked in integer micro-dollars so Redis never does float maths.
 * Worst case is computed from the maximum input we accept and maxOutputTokens
 * (Gemini counts thinking tokens inside the output cap), so we can never be
 * undercharged-against by a surprise.
 */

/** Gemini 3.5 Flash-Lite list prices, USD per 1M tokens (see PRICING_SOURCES.md). */
export const INTAKE_PRICE = { input: 0.3, output: 2.5 };
export const INTAKE_MAX_OUTPUT_TOKENS = 2000;
/** System prompt (~900 tokens) + 1200 chars of user text (~400 tokens) + safety margin. */
export const INTAKE_MAX_INPUT_TOKENS = 1800;

const toMicro = (usd: number) => Math.ceil(usd * 1_000_000);

export function worstCaseMicroUsd(): number {
  return toMicro(
    (INTAKE_MAX_INPUT_TOKENS * INTAKE_PRICE.input + INTAKE_MAX_OUTPUT_TOKENS * INTAKE_PRICE.output) / 1_000_000,
  );
}

export function actualMicroUsd(inputTokens: number, outputTokens: number): number {
  return toMicro((inputTokens * INTAKE_PRICE.input + outputTokens * INTAKE_PRICE.output) / 1_000_000);
}

/** The assignment forbids >$5/day exposure, so we refuse to run with a higher cap. */
export function dailyCapMicroUsd(): number {
  const raw = Number(process.env.LLM_DAILY_CAP_USD ?? 2);
  const capped = Number.isFinite(raw) && raw > 0 ? Math.min(raw, 4.5) : 2;
  return toMicro(capped);
}

const dayKey = () => `leanbill:llm-spend:${new Date().toISOString().slice(0, 10)}`;

// KEYS[1]=day key, ARGV[1]=amount to add, ARGV[2]=cap, ARGV[3]=ttl seconds.
// Returns 1 if reserved, 0 if it would exceed the cap. Atomic: no two requests can both squeeze under the cap.
const RESERVE_LUA = `
local spent = tonumber(redis.call('GET', KEYS[1])) or 0
local add = tonumber(ARGV[1])
if spent + add > tonumber(ARGV[2]) then
  return 0
end
redis.call('INCRBY', KEYS[1], add)
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
return 1
`;

export type Reservation = { ok: true; micro: number } | { ok: false; reason: "cap_reached" | "unavailable" };

export async function reserveSpend(): Promise<Reservation> {
  const redis = getRedis();
  if (!redis) {
    // Fail closed in production: no Redis = no way to enforce the cap = no AI.
    if (process.env.NODE_ENV === "production") return { ok: false, reason: "unavailable" };
    return { ok: true, micro: 0 }; // local dev convenience only
  }
  const micro = worstCaseMicroUsd();
  try {
    const res = await redis.eval(RESERVE_LUA, [dayKey()], [micro, dailyCapMicroUsd(), 60 * 60 * 36]);
    return res === 1 ? { ok: true, micro } : { ok: false, reason: "cap_reached" };
  } catch {
    return { ok: false, reason: "unavailable" }; // Redis error: fail closed
  }
}

/** Give back the part of the reservation we did not use (never goes below zero). */
export async function settleSpend(reservedMicro: number, usedMicro: number): Promise<void> {
  const redis = getRedis();
  const refund = Math.max(0, reservedMicro - usedMicro);
  if (!redis || refund === 0) return;
  try {
    await redis.decrby(dayKey(), refund);
  } catch {
    // If the refund fails we simply stay over-reserved, which is the safe direction.
  }
}

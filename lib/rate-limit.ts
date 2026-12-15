import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "./redis";

/**
 * Per-IP rate limiting for every public write endpoint.
 * Uses Upstash sliding-window limits in production. Without Redis (local dev only)
 * a tiny in-memory fixed window keeps the code path exercised.
 */
type Bucket = "intake" | "report" | "lead";

const RULES: Record<Bucket, { limit: number; windowSec: number }> = {
  intake: { limit: 5, windowSec: 600 }, // LLM endpoint: 5 per 10 min per IP
  report: { limit: 20, windowSec: 3600 }, // report creation: 20 per hour per IP
  lead: { limit: 5, windowSec: 3600 }, // lead form: 5 per hour per IP
};

const limiters = new Map<Bucket, Ratelimit>();
const memory = new Map<string, { count: number; resetAt: number }>();

export interface LimitResult {
  ok: boolean;
  retryAfterSec: number;
}

export async function checkRateLimit(bucket: Bucket, ip: string): Promise<LimitResult> {
  const rule = RULES[bucket];
  const redis = getRedis();

  if (redis) {
    let limiter = limiters.get(bucket);
    if (!limiter) {
      limiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(rule.limit, `${rule.windowSec} s`),
        prefix: `leanbill:rl:${bucket}`,
      });
      limiters.set(bucket, limiter);
    }
    try {
      const res = await limiter.limit(ip);
      return { ok: res.success, retryAfterSec: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)) };
    } catch {
      // Redis hiccup: for the cheap endpoints we allow; the LLM endpoint is protected again by the spend cap.
      return { ok: true, retryAfterSec: 0 };
    }
  }

  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + rule.windowSec * 1000 });
    return { ok: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  return { ok: entry.count <= rule.limit, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
}

/** Best-effort client IP behind Vercel / proxies. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

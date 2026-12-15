import { Redis } from "@upstash/redis";

/**
 * Upstash Redis over REST (works in serverless; no TCP connections to manage).
 * Returns null when not configured so callers can decide how to fail:
 *  - spend cap + AI intake: fail CLOSED (AI off) in production.
 *  - rate limits: fall back to a small in-memory limiter for local dev only.
 */
let client: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

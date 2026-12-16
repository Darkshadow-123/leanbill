import { json, readJson } from "@/lib/http";
import { runIntake } from "@/lib/intake";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { intakeRequestSchema } from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 25;

/**
 * POST /api/intake  { description }
 * Guards, in order: per-IP rate limit -> body size -> max description length ->
 * atomic spend reservation (inside runIntake) -> timeout -> schema validation.
 * Every failure returns a message the UI uses to fall back to the manual form.
 */
export async function POST(req: Request) {
  const limit = await checkRateLimit("intake", clientIp(req));
  if (!limit.ok) {
    return json({ ok: false, code: "rate_limit", message: "Too many AI requests from your network. The manual form still works." }, 429, {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  const body = await readJson(req);
  if (!body.ok) return json({ ok: false, code: "bad_request", message: body.message }, body.status);

  const parsed = intakeRequestSchema.safeParse(body.data);
  if (!parsed.success) {
    return json({ ok: false, code: "bad_request", message: "Describe your workload in 10 to 1,200 characters." }, 400);
  }

  const outcome = await runIntake(parsed.data.description);
  if (outcome.ok) return json({ ok: true, lines: outcome.lines, warnings: outcome.warnings });

  const status = outcome.code === "cap" ? 429 : 200;
  return json({ ok: false, code: outcome.code, message: outcome.reason }, status);
}

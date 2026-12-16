import { analyseWorkload } from "@/lib/engine";
import { DbNotConfiguredError, saveReport } from "@/lib/db";
import { json, readJson } from "@/lib/http";
import { newReportId } from "@/lib/id";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { workloadSchema } from "@/lib/schema";

export const runtime = "nodejs";

/**
 * POST /api/report  { lines }
 * The result is ALWAYS recomputed on the server from validated inputs. We never
 * accept a client-supplied result, so nobody can forge a shareable report.
 */
export async function POST(req: Request) {
  const limit = await checkRateLimit("report", clientIp(req));
  if (!limit.ok) {
    return json({ ok: false, message: "Too many reports from your network. Try again later." }, 429, { "Retry-After": String(limit.retryAfterSec) });
  }

  const body = await readJson(req);
  if (!body.ok) return json({ ok: false, message: body.message }, body.status);

  const parsed = workloadSchema.safeParse(body.data);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return json({ ok: false, message: `Check your inputs: ${first.path.join(".")} ${first.message}` }, 400);
  }

  const result = analyseWorkload(parsed.data.lines);
  const id = newReportId();
  try {
    await saveReport(id, parsed.data, result);
  } catch (err) {
    if (err instanceof DbNotConfiguredError) return json({ ok: false, message: "Storage is not configured." }, 503);
    return json({ ok: false, message: "Could not save the report. Please try again." }, 500);
  }
  return json({ ok: true, id });
}

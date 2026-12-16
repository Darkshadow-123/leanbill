import { DbNotConfiguredError, reportExists, getReport, saveLead } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { json, readJson } from "@/lib/http";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { leadSchema } from "@/lib/schema";

export const runtime = "nodejs";

/** POST /api/lead - email capture, shown only AFTER the user has seen results. */
export async function POST(req: Request) {
  const limit = await checkRateLimit("lead", clientIp(req));
  if (!limit.ok) {
    return json({ ok: false, message: "Too many submissions. Try again later." }, 429, { "Retry-After": String(limit.retryAfterSec) });
  }

  const body = await readJson(req);
  if (!body.ok) return json({ ok: false, message: body.message }, body.status);

  const parsed = leadSchema.safeParse(body.data);
  if (!parsed.success) return json({ ok: false, message: "Please enter a valid email address." }, 400);

  // Honeypot: bots fill the hidden field. Pretend success so they learn nothing.
  const raw = body.data as { website?: unknown };
  if (typeof raw.website === "string" && raw.website.length > 0) return json({ ok: true, emailSent: false });

  try {
    if (!(await reportExists(parsed.data.reportId))) return json({ ok: false, message: "Report not found." }, 404);
    await saveLead(parsed.data);
    const report = await getReport(parsed.data.reportId);
    const emailSent = report
      ? await sendReportEmail(parsed.data.email, report.id, report.result.totals.annualTotalSavings)
      : false;
    return json({ ok: true, emailSent });
  } catch (err) {
    if (err instanceof DbNotConfiguredError) return json({ ok: false, message: "Storage is not configured." }, 503);
    return json({ ok: false, message: "Could not save your details. Please try again." }, 500);
  }
}

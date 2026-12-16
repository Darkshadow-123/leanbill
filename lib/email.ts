import { money } from "./format";
import { siteUrl } from "./site";

/**
 * Transactional email through Resend's REST API (no SDK needed).
 * Returns false instead of throwing: a failed email must never lose the lead.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendReportEmail(to: string, reportId: string, annualSavings: number): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) return false;

  const link = `${siteUrl()}/r/${reportId}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto">
    <h2 style="margin:0 0 12px">Your Leanbill report is ready</h2>
    <p>Potential savings: <strong>${esc(money(annualSavings))} per year</strong>.</p>
    <p><a href="${esc(link)}" style="background:#111;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open your report</a></p>
    <p style="color:#666;font-size:13px">Estimates use published list prices and stated assumptions. Prices change; re-run before you act.</p>
  </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject: "Your LLM cost report", html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

"use client";

import { useId, useState } from "react";
import type { SavingsBand } from "@/lib/messaging";

/**
 * Email capture, shown only after the user has seen their results.
 * What the form offers depends on the savings band (see lib/messaging.ts).
 */
export function LeadForm({ reportId, band }: { reportId: string; band: SavingsBand }) {
  const uid = useId();
  const emailId = `${uid}-lead-email`;
  const companyId = `${uid}-lead-company`;
  const roleId = `${uid}-lead-role`;
  const spendId = `${uid}-lead-spend`;
  const priceAlert = band === "low" || band === "efficient";
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [wantsCall, setWantsCall] = useState(band === "high");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    setState("busy");
    const kind = priceAlert ? "price_alert" : wantsCall ? "call" : "report";
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, email, company, role, spendBand, kind, website }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        setState("done");
        setMessage(
          priceAlert
            ? "Done. We will email you when prices change for your stack."
            : data.emailSent
              ? "Saved. Check your inbox for the link to this report."
              : "Saved. (Email delivery is not configured here, but your report link is this page.)",
        );
      } else {
        setState("error");
        setMessage(data?.message ?? "Something went wrong. Please try again.");
      }
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  if (state === "done") return <div className="notice ok" role="status">{message}</div>;

  return (
    <form onSubmit={submit} className="stack" aria-label={priceAlert ? "Price drop alerts" : "Save this report"}>
      <div className="grid">
          <label className="field" htmlFor={emailId}>
            <span>Email</span>
            <input id={emailId} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
            <label className="field" htmlFor={companyId}>
              <span>Company (optional)</span>
              <input id={companyId} autoComplete="organization" maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} />
            </label>
              <label className="field" htmlFor={roleId}>
                <span>Role (optional)</span>
                <input id={roleId} maxLength={80} value={role} onChange={(e) => setRole(e.target.value)} />
              </label>
                <label className="field" htmlFor={spendId}>
                  <span>Monthly LLM spend (optional)</span>
                    <select id={spendId} value={spendBand} onChange={(e) => setSpendBand(e.target.value)}>
                      <option value="">Prefer not to say</option>
                      <option value="<1k">Under $1k</option>
                      <option value="1k-10k">$1k to $10k</option>
                      <option value="10k-50k">$10k to $50k</option>
                      <option value="50k+">Over $50k</option>
                    </select>
                </label>
              </div>
              {/* Honeypot: hidden from people and screen readers, tempting to bots. */}
              <div className="honey" aria-hidden="true">
                <label htmlFor={`${uid}-website`}>Website<input id={`${uid}-website`} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
              {band === "high" && (
                <label className="row small" htmlFor={`${uid}-call`} style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                  <input id={`${uid}-call`} name="wantsCall" type="checkbox" style={{ width: 20, minHeight: 20, flexShrink: 0, marginTop: 2 }} checked={wantsCall} onChange={(e) => setWantsCall(e.target.checked)} />
                  <span>Yes, I would like a call with Meterline about committed capacity.</span>
                </label>
              )}
              {state === "error" && <div className="notice error" role="alert">{message}</div>}
              <div>
                <button className="btn" type="submit" disabled={state === "busy"}>
                  {state === "busy" ? "Saving..." : priceAlert ? "Tell me when prices drop" : wantsCall ? "Save report and book a call" : "Email me this report"}
                </button>
              </div>
            </form>
            );
}

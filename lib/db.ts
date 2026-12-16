import { neon } from "@neondatabase/serverless";
import type { ReportResult } from "./engine";
import { REPORT_ID_RE } from "./id";
import type { LeadInput, WorkloadInput } from "./schema";

/**
 * Neon Postgres access over HTTP (serverless-friendly: no pooled TCP connections to manage).
 * Plain parameterised SQL via tagged templates, so user input is never concatenated into queries.
 */
function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DbNotConfiguredError();
  return neon(url);
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set");
  }
}

export interface StoredReport {
  id: string;
  workload: WorkloadInput;
  result: ReportResult;
  createdAt: string;
}

export async function saveReport(id: string, workload: WorkloadInput, result: ReportResult): Promise<void> {
  const db = sql();
  await db`
    INSERT INTO reports (id, workload, result, engine_version, current_monthly, total_monthly_savings)
    VALUES (${id}, ${JSON.stringify(workload)}::jsonb, ${JSON.stringify(result)}::jsonb,
            ${result.engineVersion}, ${result.totals.current.toFixed(2)}, ${result.totals.totalSavings.toFixed(2)})
  `;
}

export async function getReport(id: string): Promise<StoredReport | null> {
  if (!REPORT_ID_RE.test(id)) return null;
  const rows = await sql()`SELECT id, workload, result, created_at FROM reports WHERE id = ${id} LIMIT 1`;
  const row = rows[0];
  if (!row) return null;
  return { id: row.id, workload: row.workload, result: row.result, createdAt: String(row.created_at) };
}

/** Upsert keeps submissions idempotent: the same report+email+kind updates in place. */
export async function saveLead(lead: LeadInput): Promise<void> {
  await sql()`
    INSERT INTO leads (report_id, email, company, role, spend_band, kind)
    VALUES (${lead.reportId}, ${lead.email}, ${lead.company}, ${lead.role}, ${lead.spendBand}, ${lead.kind})
    ON CONFLICT ON CONSTRAINT leads_unique_submission
    DO UPDATE SET company = EXCLUDED.company, role = EXCLUDED.role, spend_band = EXCLUDED.spend_band
  `;
}

export async function reportExists(id: string): Promise<boolean> {
  if (!REPORT_ID_RE.test(id)) return false;
  const rows = await sql()`SELECT 1 AS ok FROM reports WHERE id = ${id} LIMIT 1`;
  return rows.length > 0;
}

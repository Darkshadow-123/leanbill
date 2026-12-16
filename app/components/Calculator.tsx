"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseSavedForm } from "@/lib/form-storage";
import { LIMITS, formatWorkloadError, workloadSchema } from "@/lib/schema";
import type { IntakeLine, WorkloadLine } from "@/lib/types";
import { LineEditor, type LineState } from "./LineEditor";

const STORAGE_KEY = "leanbill:form:v1";
const BRIEF_EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

let counter = 0;
const newKey = () => `l${Date.now().toString(36)}${counter++}`;

const blankLine = (key = newKey()): LineState => ({
  key,
  label: "My workload",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 50_000,
  inputTokens: 1_500,
  outputTokens: 300,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.4,
  batchShare: 0,
  inferred: [],
});

const fromIntake = (l: IntakeLine): LineState => ({ ...l, key: newKey() });

type Notice = { kind: "error" | "warn" | "ok"; text: string } | null;

export function Calculator() {
  const router = useRouter();
  const [lines, setLines] = useState<LineState[]>(() => [blankLine("initial")]);
  const [description, setDescription] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<"intake" | "report" | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Restore form state saved by a previous visit. Runs once, after mount, to avoid hydration mismatches.
  useEffect(() => {
    try {
      const { lines: restored, description: savedDesc } = parseSavedForm(localStorage.getItem(STORAGE_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage after mount
      if (restored.length > 0) setLines(restored);
      if (savedDesc) setDescription(savedDesc);
    } catch {
      /* Corrupt or blocked storage: start fresh. */
    }
    setHydrated(true);
  }, []);

  // Persist on every change, but only after the restore above so we never overwrite saved data with defaults.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, description }));
    } catch {
      /* Storage full or disabled: the tool still works, it just will not remember. */
    }
  }, [lines, description, hydrated]);

  function updateLine(key: string, patch: Partial<WorkloadLine>, edited: keyof WorkloadLine) {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch, inferred: l.inferred.filter((f) => f !== edited) } : l)),
    );
  }

  async function runIntake() {
    setNotice(null);
    setBusy("intake");
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ok && Array.isArray(data.lines)) {
        setLines((data.lines as IntakeLine[]).map(fromIntake));
        const warnings: string[] = data.warnings ?? [];
        setNotice({
          kind: warnings.length ? "warn" : "ok",
          text: `We filled in ${data.lines.length} workload${data.lines.length > 1 ? "s" : ""}. Values marked "estimated" are guesses: check them, then calculate.${warnings.length ? " " + warnings.join(" ") : ""}`,
        });
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        // Any failure drops back to the manual form: the tool never depends on the AI.
        setNotice({ kind: "error", text: `${data?.message ?? "The AI helper is unavailable."} Fill in the form below instead.` });
      }
    } catch {
      setNotice({ kind: "error", text: "Could not reach the AI helper. Fill in the form below instead." });
    } finally {
      setBusy(null);
    }
  }

  async function calculate() {
    setNotice(null);
    const payload = { lines: lines.map(({ key: _key, inferred: _inferred, ...rest }) => { void _key; void _inferred; return rest; }) };
    const check = workloadSchema.safeParse(payload);
    if (!check.success) {
      setNotice({ kind: "error", text: formatWorkloadError(check.error) });
      return;
    }
    setBusy("report");
    try {
      const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(check.data) });
      const data = await res.json().catch(() => null);
      if (data?.ok && data.id) {
        router.push(`/r/${data.id}`);
      } else {
        setNotice({ kind: "error", text: data?.message ?? "Something went wrong. Please try again." });
        setBusy(null);
      }
    } catch {
      setNotice({ kind: "error", text: "Network error. Please try again." });
      setBusy(null);
    }
  }

  const tooLong = description.length > LIMITS.maxDescriptionChars;

  return (
    <div className="stack" style={{ gap: 28 }}>
      <section className="card intake-card" aria-labelledby="describe-h">
        <div className="intake-head">
          <div>
            <p className="kicker">Step 1 · Plain-English helper (optional)</p>
            <h2 id="describe-h" className="intake-title">Describe your workload</h2>
            <p className="step-sub">
              Write what you run in plain English—we fill in the form below so you can check or adjust every number before calculating.
            </p>
          </div>
        </div>

        <div className="textarea-wrap">
          <div className="textarea-bar">
            <label className="textarea-label" htmlFor="description">What do you run on LLM APIs?</label>
            <button type="button" className="btn ghost small" onClick={() => setDescription(BRIEF_EXAMPLE)}>
              Use an example
            </button>
          </div>
          <textarea
            id="description"
            className="intake-input"
            value={description}
            maxLength={LIMITS.maxDescriptionChars + 200}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={BRIEF_EXAMPLE}
          />
        </div>

        <div className="intake-foot">
          <div className="row" style={{ gap: 14 }}>
            <button type="button" className="btn" onClick={runIntake} disabled={busy !== null || description.trim().length < 10 || tooLong}>
              {busy === "intake" ? "Reading..." : "Fill the form for me"}
            </button>
            {description.trim().length < 10 && (
              <span className="small muted">Enter 10+ characters, or try the example.</span>
            )}
          </div>
          <span className={`small ${tooLong ? "" : "muted"}`} style={{ fontVariantNumeric: "tabular-nums", ...(tooLong ? { color: "var(--error)" } : {}) }} aria-live="polite">
            {description.length} / {LIMITS.maxDescriptionChars}
          </span>
        </div>
      </section>

      {notice && (
        <div className={`notice ${notice.kind === "error" ? "error" : notice.kind === "ok" ? "ok" : ""}`} role={notice.kind === "error" ? "alert" : "status"}>
          {notice.text}
        </div>
      )}

      <div ref={formRef} className="stack" style={{ gap: 20 }} aria-label="Workload form">
        <div className="workloads-bar">
          <div>
            <p className="kicker">Step 2 · Review &amp; edit</p>
            <h2 className="intake-title">Your workloads</h2>
            <p className="step-sub">
              Adjust models, tokens, or batch shares below—group minor endpoints if you run more than 8.
            </p>
          </div>
          <span className="pill" style={{ fontVariantNumeric: "tabular-nums" }}>
            {lines.length} of {LIMITS.maxLines} max
          </span>
        </div>
        {lines.map((line, i) => (
          <LineEditor
            key={line.key}
            line={line}
            index={i}
            canRemove={lines.length > 1}
            onChange={(patch, edited) => updateLine(line.key, patch, edited)}
            onRemove={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
          />
        ))}
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button
            type="button"
            className="btn ghost"
            disabled={lines.length >= LIMITS.maxLines}
            onClick={() => setLines((prev) => [...prev, { ...blankLine(), label: `Workload ${prev.length + 1}` }])}
          >
            Add another workload
          </button>
          <button type="button" className="btn" onClick={calculate} disabled={busy !== null}>
            {busy === "report" ? "Calculating..." : "Calculate my savings"}
          </button>
        </div>
      </div>
    </div>
  );
}

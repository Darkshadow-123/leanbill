"use client";

import { MODELS, getModel } from "@/lib/models";
import { WORKLOAD_FIELD_LABELS } from "@/lib/schema";
import {
  PROVIDERS,
  PROVIDER_LABEL,
  QUALITY_LABEL,
  QUALITY_REQS,
  TASK_LABEL,
  TASK_TYPES,
  type QualityReq,
  type TaskType,
  type WorkloadLine,
} from "@/lib/types";
import { TIER_LABEL, tierFor } from "@/lib/tiers";

export interface LineState extends WorkloadLine {
  key: string;
  /** Fields the AI estimated. Cleared per-field as soon as the user edits it. */
  inferred: Array<keyof WorkloadLine>;
}

interface Props {
  line: LineState;
  index: number;
  canRemove: boolean;
  onChange: (patch: Partial<WorkloadLine>, edited: keyof WorkloadLine) => void;
  onRemove: () => void;
}

function Field({ id, label, estimated, children }: { id: string; label: string; estimated: boolean; children: React.ReactNode }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-head">
        {label}
        {estimated && <>{" "}<span className="badge" title="The AI estimated this value. Check it.">estimated</span></>}
      </span>
      {children}
    </label>
  );
}

const num = (v: string) => (v === "" ? 0 : Number(v));

export function LineEditor({ line, index, canRemove, onChange, onRemove }: Props) {
  const id = (f: string) => `${f}-${line.key}`;
  const est = (f: keyof WorkloadLine) => line.inferred.includes(f);
  const model = getModel(line.modelId);

  const heading = line.label.trim() || `Workload ${index + 1}`;
  const tierLabel = model ? `${TIER_LABEL[tierFor(model, line.task)]} tier` : null;

  return (
    <section className="card workload-card" aria-labelledby={id("heading")}>
      <div className="workload-head">
        <div>
          <p className="kicker">Workload {index + 1}</p>
          <h3 id={id("heading")} className="workload-title">{heading}</h3>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {tierLabel && <span className="pill">{tierLabel}</span>}
          {canRemove && <button type="button" className="btn ghost small" onClick={onRemove} aria-label={`Remove workload ${index + 1}`}>Remove</button>}
        </div>
      </div>

      <div className="grid grid-4">
        <Field id={id("label")} label={WORKLOAD_FIELD_LABELS.label} estimated={false}>
          <input id={id("label")} value={line.label} maxLength={60} onChange={(e) => onChange({ label: e.target.value }, "label")} />
        </Field>
        <Field id={id("model")} label={WORKLOAD_FIELD_LABELS.modelId} estimated={est("modelId")}>
          <select id={id("model")} value={line.modelId} onChange={(e) => onChange({ modelId: e.target.value }, "modelId")}>
            {PROVIDERS.map((p) => (
              <optgroup key={p} label={PROVIDER_LABEL[p]}>
                {MODELS.filter((m) => m.provider === p).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field id={id("task")} label={WORKLOAD_FIELD_LABELS.task} estimated={est("task")}>
          <select id={id("task")} value={line.task} onChange={(e) => onChange({ task: e.target.value as TaskType }, "task")}>
            {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_LABEL[t]}</option>)}
          </select>
        </Field>
        <Field id={id("quality")} label={WORKLOAD_FIELD_LABELS.quality} estimated={est("quality")}>
          <select id={id("quality")} value={line.quality} onChange={(e) => onChange({ quality: e.target.value as QualityReq }, "quality")}>
            {QUALITY_REQS.map((q) => <option key={q} value={q}>{QUALITY_LABEL[q]}</option>)}
          </select>
        </Field>
      </div>

      <div className="workload-metrics">
        <div className="grid grid-5">
          <Field id={id("req")} label={WORKLOAD_FIELD_LABELS.requestsPerMonth} estimated={est("requestsPerMonth")}>
            <input id={id("req")} type="number" inputMode="numeric" min={1} value={line.requestsPerMonth || ""} onChange={(e) => onChange({ requestsPerMonth: num(e.target.value) }, "requestsPerMonth")} />
          </Field>
          <Field id={id("in")} label={WORKLOAD_FIELD_LABELS.inputTokens} estimated={est("inputTokens")}>
            <input id={id("in")} type="number" inputMode="numeric" min={1} value={line.inputTokens || ""} onChange={(e) => onChange({ inputTokens: num(e.target.value) }, "inputTokens")} />
          </Field>
          <Field id={id("out")} label={WORKLOAD_FIELD_LABELS.outputTokens} estimated={est("outputTokens")}>
            <input id={id("out")} type="number" inputMode="numeric" min={0} value={line.outputTokens || ""} onChange={(e) => onChange({ outputTokens: num(e.target.value) }, "outputTokens")} />
          </Field>
          <Field id={id("prefix")} label={WORKLOAD_FIELD_LABELS.prefixShare} estimated={est("prefixShare")}>
            <input id={id("prefix")} type="number" inputMode="numeric" min={0} max={100} value={Math.round(line.prefixShare * 100)} onChange={(e) => onChange({ prefixShare: Math.min(1, Math.max(0, num(e.target.value) / 100)) }, "prefixShare")} />
          </Field>
          <Field id={id("batch")} label={WORKLOAD_FIELD_LABELS.batchShare} estimated={est("batchShare")}>
            <input id={id("batch")} type="number" inputMode="numeric" min={0} max={100} value={Math.round(line.batchShare * 100)} onChange={(e) => onChange({ batchShare: Math.min(1, Math.max(0, num(e.target.value) / 100)) }, "batchShare")} />
          </Field>
        </div>
      </div>

      {model && (
        <div className="workload-foot">
          <span className="small muted">
            {model.name} is placed in {TIER_LABEL[tierFor(model, line.task)]} tier for {TASK_LABEL[line.task].toLowerCase()}.
          </span>
        </div>
      )}
    </section>
  );
}

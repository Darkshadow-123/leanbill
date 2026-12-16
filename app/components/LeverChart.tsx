import { money } from "@/lib/format";
import type { Lever } from "@/lib/engine";

const LABELS: Record<Exclude<Lever, "committed">, string> = {
  downgrade: "Switch model",
  caching: "Caching",
  batch: "Batch",
  routing: "Routing",
};

const fmt = (value: number) => (value > 1e-9 ? money(value) : "not applied");

/** Server-rendered bars (no chart library = no JS shipped, good for Lighthouse). Text values keep it accessible. */
export function LeverChart({ byLever }: { byLever: Record<Lever, number> }) {
  const entries = (Object.keys(LABELS) as Array<keyof typeof LABELS>).map((k) => ({ key: k, label: LABELS[k], value: byLever[k] }));
  const max = Math.max(...entries.map((e) => e.value), byLever.committed, 1);
  const row = (label: string, value: number, muted = false) => (
    <div className="bar-row" key={label}>
      <span>{label}</span>
      <div className="bar-track" aria-hidden="true">
        <div className={`bar-fill${muted ? " muted-fill" : ""}`} style={{ width: `${Math.max(value > 1e-9 ? 2 : 0, (value / max) * 100)}%` }} />
      </div>
      <span className="bar-val">{fmt(value)}</span>
    </div>
  );
  return (
      <div
        className="bars"
        role="img"
        aria-label={`Monthly savings by lever: ${entries.map((e) => `${e.label} ${fmt(e.value)}`).join(", ")}, plus ${fmt(byLever.committed)} from Meterline committed capacity`}
      >
        {entries.map((e) => row(e.label, e.value))}
        {row("Meterline*", byLever.committed, true)}
      </div>
      );
}

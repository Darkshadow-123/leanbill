import { CHECKED } from "@/lib/models";
import { Calculator } from "./components/Calculator";

export default function Home() {
  return (
    <div className="wrap">
      <section className="hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          <span>LLM cost optimizer · 6 providers · Prices checked {CHECKED}</span>
        </div>
        <h1>See how much cheaper your LLM bill could be</h1>
        <p className="hero-lead">
          Describe how you use LLM APIs. Get a line-by-line breakdown of cheaper models, caching, batching and routing,
          built from published list prices. <strong className="lead-em">Free, no account.</strong>
        </p>
      </section>
      <Calculator />
      <p className="muted small" style={{ marginTop: 32 }}>
        Estimates use official list prices checked on {CHECKED} and the assumptions shown on every report.
        Nothing is saved on our servers until you calculate. If you use the AI helper, your description is sent to
        Google&apos;s Gemini API to fill in the form. Your inputs stay in this browser so a reload doesn&apos;t lose them.
      </p>
    </div>
  );
}

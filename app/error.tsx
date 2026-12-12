"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap">
      <h1>Something went wrong</h1>
      <p className="muted" style={{ margin: "12px 0 24px" }}>We could not load this page. Your inputs are saved in this browser.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}

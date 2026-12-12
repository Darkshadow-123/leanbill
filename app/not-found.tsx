import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap">
      <h1>Report not found</h1>
      <p className="muted" style={{ margin: "12px 0 24px" }}>That link may be mistyped, or the report no longer exists.</p>
      <Link className="btn" href="/">Run a new analysis</Link>
    </div>
  );
}

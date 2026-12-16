"use client";

import { useState } from "react";

export function CopyLink() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", window.location.href);
    }
  }
  return (
    <button type="button" className="btn ghost small" onClick={copy} aria-live="polite">
      {copied ? "Link copied" : "Copy share link"}
    </button>
  );
}

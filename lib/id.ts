import { randomBytes } from "node:crypto";

/** 11-char URL-safe id from 64 random bits: unguessable, so report links are effectively private-by-link. */
export function newReportId(): string {
  return randomBytes(8).toString("base64url");
}

export const REPORT_ID_RE = /^[A-Za-z0-9_-]{8,16}$/;

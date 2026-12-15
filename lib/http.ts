import { NextResponse } from "next/server";

/** Small JSON helpers + a body-size guard shared by every API route. */
export const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers });

const MAX_BODY_BYTES = 20_000;

/** Read and parse a JSON body, refusing oversized or malformed payloads. */
export async function readJson(req: Request): Promise<{ ok: true; data: unknown } | { ok: false; status: number; message: string }> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return { ok: false, status: 413, message: "Request too large." };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return { ok: false, status: 413, message: "Request too large." };
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, message: "Invalid JSON." };
  }
}

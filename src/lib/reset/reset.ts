import { createHash, timingSafeEqual } from "node:crypto";
import { isBeingRead, listRows } from "../enquiries";
import type { Kv } from "../kv";

/** Every key the app writes. The demo drafts go too, so a reset leaves a fresh page. */
const PREFIXES = [
  "enquiries",
  "enquiry:",
  "extraction:",
  "draft:",
  "process-lock:",
  "draft-lock:",
  "demo-proposal:",
  "demo-proposal-by-enquiry:",
] as const;

export const MIN_RESET_KEY_LENGTH = 16;

export type ResetResult = { ok: true; deleted: number } | { ok: false; reason: "busy" };

/**
 * Deletes everything the app has stored. Refused while the AI is still reading rows:
 * a worker finishing after the reset would write its result back into the empty page.
 * Drafts already created in Proposales (live mode) are not touched.
 */
export async function resetAll(kv: Kv, now: number, today: string): Promise<ResetResult> {
  const rows = await listRows(kv, now, today);
  if (rows.some((row) => isBeingRead(row.status))) return { ok: false, reason: "busy" };
  let deleted = 0;
  for (const prefix of PREFIXES) deleted += await kv.deleteByPrefix(prefix);
  return { ok: true, deleted };
}

/** The reset is only offered when RESET_KEY is set, and long enough not to be guessed. */
export function resetKeyFromEnv(env: Record<string, string | undefined> = process.env): string | null {
  const key = env.RESET_KEY?.trim();
  return key && key.length >= MIN_RESET_KEY_LENGTH ? key : null;
}

/** Compares in constant time, so the key can't be found one character at a time. */
export function resetKeyMatches(given: unknown, expected: string | null): boolean {
  if (!expected || typeof given !== "string" || given.length === 0) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(given.trim()), hash(expected));
}

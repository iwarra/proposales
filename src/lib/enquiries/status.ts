import type { Reading } from "../ai";
import { decide } from "../decide";
import type { Kv } from "../kv";
import { keys, type Enquiry, type Extraction } from "./store";

type Draft = { uuid: string; url: string };

export type RowStatus =
  | { status: "drafted"; draft: Draft }
  | { status: "reading" }
  | { status: "received"; stuck: boolean }
  | { status: "failed"; stage: "ai" | "draft"; error: string }
  | { status: "blocked"; reasons: string[] }
  | { status: "ready" };

export type Row = { enquiry: Enquiry; reading: Reading | null; status: RowStatus };

/** A row not read this long after upload, with no worker on it, gets a Retry button. */
export const STUCK_AFTER_MS = 60_000;

/** Statuses are never stored. The first rule that matches wins. */
export function rowStatus(input: {
  enquiry: Enquiry;
  extraction: Extraction | null;
  draft: Draft | null;
  locked: boolean;
  now: number;
  today: string;
}): RowStatus {
  const { enquiry, extraction, draft, locked, now, today } = input;
  if (draft) return { status: "drafted", draft };
  if (locked) return { status: "reading" };
  if (!extraction) return { status: "received", stuck: now - enquiry.uploadedAt >= STUCK_AFTER_MS };
  if (extraction.error) return { status: "failed", stage: extraction.error.stage, error: extraction.error.message };
  if (!extraction.reading) return { status: "received", stuck: true };
  const decision = decide(extraction.reading, today);
  if (decision.action === "block") return { status: "blocked", reasons: decision.reasons };
  return { status: "ready" };
}

/** Received but not stuck, or reading: the AI is still on it, so the page keeps refreshing. */
export function isBeingRead(status: RowStatus): boolean {
  return status.status === "reading" || (status.status === "received" && !status.stuck);
}

export type ReadingProgress = { total: number; done: number; reading: number; queued: number };

/**
 * Progress of the newest upload that still has rows being read. One upload shares one uploadedAt,
 * so its rows are the batch. Null when nothing is being read.
 */
export function readingProgress(rows: Row[]): ReadingProgress | null {
  const busy = rows.filter((row) => isBeingRead(row.status));
  if (busy.length === 0) return null;
  const uploadedAt = Math.max(...busy.map((row) => row.enquiry.uploadedAt));
  const batch = rows.filter((row) => row.enquiry.uploadedAt === uploadedAt);
  const reading = batch.filter((row) => row.status.status === "reading").length;
  const queued = batch.filter((row) => row.status.status === "received" && !row.status.stuck).length;
  return { total: batch.length, done: batch.length - reading - queued, reading, queued };
}

/** Every uploaded row with its status, newest upload first. */
export async function listRows(kv: Kv, now: number, today: string): Promise<Row[]> {
  const ids = await kv.zrangeNewestFirst(keys.enquiries);
  if (ids.length === 0) return [];
  const [enquiries, extractions, drafts, locks] = await Promise.all([
    kv.mget<Enquiry>(ids.map(keys.enquiry)),
    kv.mget<Extraction>(ids.map(keys.extraction)),
    kv.mget<Draft>(ids.map(keys.draft)),
    kv.mget<string>(ids.map(keys.processLock)),
  ]);
  return ids.flatMap((_, i) => {
    const enquiry = enquiries[i];
    if (!enquiry) return [];
    const extraction = extractions[i];
    const status = rowStatus({ enquiry, extraction, draft: drafts[i], locked: locks[i] !== null, now, today });
    return [{ enquiry, reading: extraction?.reading ?? null, status }];
  });
}

/** Today's date in UTC, as decide() expects it. */
export const todayUtc = (now: number) => new Date(now).toISOString().slice(0, 10);

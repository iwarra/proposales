import { describe, expect, it } from "vitest";
import { keys, saveUpload, todayUtc } from "../enquiries";
import { acquireLock, createMemoryKv } from "../kv";
import { createDemoProposalesClient } from "../proposales";
import { resetAll, resetKeyFromEnv, resetKeyMatches } from "./reset";

const NOW = Date.UTC(2026, 11, 18);
const TODAY = todayUtc(NOW);
const row = { columns: { Info: "Kick-off" }, message: "Kick-off", company: null, contactName: null, contactEmail: null, receivedAt: null };

describe("resetAll", () => {
  it("deletes every key the app wrote and keeps others", async () => {
    const kv = createMemoryKv();
    // Uploaded a minute ago, so the row is no longer waiting to be read.
    const { added } = await saveUpload(kv, [row], NOW - 60_000);
    const id = added[0].id;
    await kv.set(keys.extraction(id), { reading: null, error: { stage: "ai", message: "x" } });
    await kv.set(keys.draft(id), { uuid: "u", url: "/u" });
    await createDemoProposalesClient(kv).createProposal({
      company_id: 1,
      language: "en",
      title_md: "t",
      description_md: "d",
      data: { enquiry_id: id, source: "enquiry-desk" },
    });
    await kv.set("someone-else", 1);

    expect(await resetAll(kv, NOW, TODAY)).toEqual({ ok: true, deleted: 6 });
    expect(await kv.zrangeNewestFirst(keys.enquiries)).toEqual([]);
    expect(await kv.get(keys.enquiry(id))).toBeNull();
    expect(await kv.get(keys.draft(id))).toBeNull();
    expect(await kv.get("someone-else")).toBe(1);
  });

  it("refuses while a row is being read", async () => {
    const kv = createMemoryKv();
    const { added } = await saveUpload(kv, [row], NOW - 60_000);
    await acquireLock(kv, keys.processLock(added[0].id), 60);
    expect(await resetAll(kv, NOW, TODAY)).toEqual({ ok: false, reason: "busy" });
    expect(await kv.get(keys.enquiry(added[0].id))).not.toBeNull();
  });

  it("refuses while a new row is still waiting to be read", async () => {
    const kv = createMemoryKv();
    await saveUpload(kv, [row], NOW);
    expect(await resetAll(kv, NOW, TODAY)).toEqual({ ok: false, reason: "busy" });
  });
});

describe("reset key", () => {
  const key = "a-long-enough-reset-key";

  it("is off unless RESET_KEY is set and at least 16 characters", () => {
    expect(resetKeyFromEnv({})).toBeNull();
    expect(resetKeyFromEnv({ RESET_KEY: "short" })).toBeNull();
    expect(resetKeyFromEnv({ RESET_KEY: ` ${key} ` })).toBe(key);
  });

  it("matches only the exact key", () => {
    expect(resetKeyMatches(key, key)).toBe(true);
    expect(resetKeyMatches(` ${key}`, key)).toBe(true);
    for (const bad of ["", "a-long-enough-reset-ke", null, 42]) expect(resetKeyMatches(bad, key)).toBe(false);
    expect(resetKeyMatches(key, null)).toBe(false);
  });
});

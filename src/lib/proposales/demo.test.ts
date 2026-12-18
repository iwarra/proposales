import { describe, expect, it } from "vitest";
import { createMemoryKv } from "../kv";
import type { ProposalBody } from "./body";
import { createDemoProposalesClient, isDemoProposalId, loadDemoProposal } from "./demo";
import { createProposalesFromEnv, proposalesMode } from "./from-env";

const body: ProposalBody = {
  company_id: 1,
  language: "en",
  title_md: "Northwind: Kick-off, 12 Mar 2027 – 13 Mar 2027",
  description_md: "*Dates:* 12 Mar 2027 – 13 Mar 2027",
  data: { enquiry_id: "enq-1", source: "enquiry-desk" },
};
const UUID = "0b7c6a8e-2f1d-4c3b-9a5e-6d7f8e9a0b1c";

describe("demo Proposales client", () => {
  it("saves the draft and links to the app's own page", async () => {
    const kv = createMemoryKv();
    const client = createDemoProposalesClient(kv, { now: () => 42, newId: () => UUID });
    expect(await client.createProposal(body)).toEqual({ uuid: UUID, url: `/demo/proposals/${UUID}` });
    expect(await loadDemoProposal(kv, UUID)).toEqual({ uuid: UUID, createdAt: 42, body });
  });

  it("finds a draft by enquiry id, so a draft is never created twice", async () => {
    const kv = createMemoryKv();
    const client = createDemoProposalesClient(kv, { newId: () => UUID });
    expect(await client.findByEnquiryId("enq-1")).toBeNull();
    await client.createProposal(body);
    expect(await client.findByEnquiryId("enq-1")).toEqual({ uuid: UUID, url: `/demo/proposals/${UUID}` });
    expect(await client.findByEnquiryId("enq-2")).toBeNull();
  });

  it("accepts only uuids as draft ids", () => {
    expect(isDemoProposalId(UUID)).toBe(true);
    for (const bad of ["", "abc", `${UUID}x`, "../enquiry:1", 42]) expect(isDemoProposalId(bad)).toBe(false);
  });
});

describe("PROPOSALES_MODE", () => {
  it("defaults to live and accepts demo", () => {
    expect(proposalesMode({})).toBe("live");
    expect(proposalesMode({ PROPOSALES_MODE: " Demo " })).toBe("demo");
    expect(() => proposalesMode({ PROPOSALES_MODE: "fake" })).toThrow("PROPOSALES_MODE must be live or demo.");
  });

  it("needs no Proposales variables in demo mode", () => {
    const { mode, companyId } = createProposalesFromEnv(createMemoryKv(), { PROPOSALES_MODE: "demo" });
    expect({ mode, companyId }).toEqual({ mode: "demo", companyId: 1 });
  });
});

import { randomUUID } from "node:crypto";
import type { Kv } from "../kv";
import type { ProposalBody } from "./body";
import type { DraftRef, ProposalesClient } from "./client";

/** A draft kept in this app's Redis instead of Proposales. */
export type DemoProposal = { uuid: string; createdAt: number; body: ProposalBody };

export const demoKeys = {
  proposal: (uuid: string) => `demo-proposal:${uuid}`,
  byEnquiry: (enquiryId: string) => `demo-proposal-by-enquiry:${enquiryId}`,
};

/** Where the app shows a demo draft. */
export const demoProposalUrl = (uuid: string) => `/demo/proposals/${uuid}`;

export const isDemoProposalId = (uuid: unknown): uuid is string =>
  typeof uuid === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid);

export const loadDemoProposal = (kv: Kv, uuid: string) => kv.get<DemoProposal>(demoKeys.proposal(uuid));

/**
 * Stands in for Proposales when there's no API access. Drafts are saved in Redis and shown at demoProposalUrl().
 * It answers like the real client, so ensureDraft()'s guards (search before create) work the same.
 */
export function createDemoProposalesClient(kv: Kv, deps: { now?: () => number; newId?: () => string } = {}): ProposalesClient {
  const now = deps.now ?? Date.now;
  const newId = deps.newId ?? randomUUID;
  const ref = (uuid: string): DraftRef => ({ uuid, url: demoProposalUrl(uuid) });

  return {
    async createProposal(body) {
      const uuid = newId();
      const proposal: DemoProposal = { uuid, createdAt: now(), body };
      await kv.set(demoKeys.proposal(uuid), proposal);
      await kv.set(demoKeys.byEnquiry(body.data.enquiry_id), uuid);
      return ref(uuid);
    },

    async findByEnquiryId(enquiryId) {
      const uuid = await kv.get<string>(demoKeys.byEnquiry(enquiryId));
      return uuid ? ref(uuid) : null;
    },
  };
}

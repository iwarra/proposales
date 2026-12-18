import { optionalEnv } from "../env";
import type { Kv } from "../kv";
import { createProposalesClientFromEnv, type ProposalesClient } from "./client";
import { createDemoProposalesClient } from "./demo";

export type ProposalesMode = "live" | "demo";

/** PROPOSALES_MODE: live (default) talks to Proposales; demo keeps drafts in this app's Redis. */
export function proposalesMode(env: Record<string, string | undefined> = process.env): ProposalesMode {
  const mode = optionalEnv("PROPOSALES_MODE", "live", env).toLowerCase();
  if (mode === "live" || mode === "demo") return mode;
  throw new Error("PROPOSALES_MODE must be live or demo.");
}

/** The client for the configured mode. Demo needs no Proposales variables; its company id is only a placeholder. */
export function createProposalesFromEnv(
  kv: Kv,
  env: Record<string, string | undefined> = process.env,
): { client: ProposalesClient; companyId: number; mode: ProposalesMode } {
  const mode = proposalesMode(env);
  if (mode === "demo") return { client: createDemoProposalesClient(kv), companyId: 1, mode };
  return { ...createProposalesClientFromEnv(), mode };
}

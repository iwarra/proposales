import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { createUpstashKv } from "@/lib/kv";
import { isDemoProposalId, loadDemoProposal, type Recipient } from "@/lib/proposales";
import { Card } from "@/ui";

export const metadata: Metadata = { title: "Demo draft · Enquiry desk", robots: { index: false } };

/**
 * Proposales' markdown, as body.ts writes it: *text* is bold, a newline is a line break,
 * a blank line starts a paragraph. React escapes the text, so nothing in it can become HTML.
 */
function ProposalesMarkdown({ text }: { text: string }) {
  const inline = (line: string): ReactNode[] =>
    line.split(/(\*[^*\n]+\*)/g).map((part, i) =>
      part.length > 2 && part.startsWith("*") && part.endsWith("*") ? <strong key={i}>{part.slice(1, -1)}</strong> : part,
    );
  return (
    <div className="space-y-4">
      {text.split(/\n{2,}/).map((paragraph, i) => (
        <p key={i}>
          {paragraph.split("\n").map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {inline(line)}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

function recipientLines(recipient: Recipient | undefined): string[] {
  if (!recipient) return [];
  const name = [recipient.first_name, recipient.last_name].filter(Boolean).join(" ");
  return [name, recipient.company_name, recipient.email].filter((line): line is string => Boolean(line));
}

export default async function DemoProposalPage({ params }: PageProps<"/demo/proposals/[uuid]">) {
  await connection();
  const { uuid } = await params;
  if (!isDemoProposalId(uuid)) notFound();
  const proposal = await loadDemoProposal(createUpstashKv(), uuid);
  if (!proposal) notFound();

  const { body, createdAt } = proposal;
  const recipient = recipientLines(body.recipient);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="text-sm">
        <Link href="/" className="text-muted">
          ← Enquiry desk
        </Link>
      </p>
      <header className="mt-6 mb-8">
        <p className="text-xl font-medium text-muted">Draft proposal</p>
        <h1 className="mt-1 text-3xl break-words sm:text-4xl">
          <ProposalesMarkdown text={body.title_md} />
        </h1>
        <p className="mt-3 text-sm text-muted">Created {new Date(createdAt).toISOString().slice(0, 16).replace("T", " ")} UTC</p>
      </header>

      {recipient.length > 0 && (
        <Card tone="surface" className="mb-6 p-4 sm:p-5">
          <h2 className="text-sm text-muted">Recipient</h2>
          <p className="mt-1">
            {recipient.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
        </Card>
      )}

      <Card className="p-4 break-words sm:p-6">
        <ProposalesMarkdown text={body.description_md} />
      </Card>
    </main>
  );
}

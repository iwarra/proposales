"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/ui";
import { resetData, type ResetState } from "./actions";

/** Deletes every stored row and draft, for a fresh page before a demo. */
export function ResetForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetData, { kind: "idle" });

  // A full reload also clears the upload form's last message, so the page is truly fresh.
  useEffect(() => {
    if (state.kind === "done") window.location.reload();
  }, [state]);

  return (
    <details className="mt-20 border-t border-line pt-6 text-sm">
      <summary className="w-fit cursor-pointer text-muted">Reset data</summary>
      <p className="mt-3 max-w-xl text-muted">
        Deletes every uploaded enquiry, reading and saved draft link, so the page starts empty.
        {demo ? " Demo drafts are deleted too." : " Drafts already in Proposales stay there."}
      </p>
      <form
        action={action}
        onSubmit={(event) => {
          if (!window.confirm("Delete all enquiries and drafts? This can't be undone.")) event.preventDefault();
        }}
        className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        {/* A hidden username lets password managers save the key for this site. */}
        <input type="text" name="username" autoComplete="username" value="reset" readOnly hidden />
        <label htmlFor="reset-key" className="sr-only">
          Reset key
        </label>
        <input
          id="reset-key"
          name="key"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Reset key"
          disabled={pending}
          className="h-9 w-full rounded-full border border-line bg-background px-4 text-foreground sm:w-64"
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Deleting…" : "Delete all data"}
        </Button>
      </form>
      <div aria-live="polite">{state.kind === "error" && <p className="mt-3 text-danger">{state.message}</p>}</div>
    </details>
  );
}

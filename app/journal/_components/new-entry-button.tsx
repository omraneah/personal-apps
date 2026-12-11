"use client";

import { useTransition } from "react";
import { createEntryAction } from "@/app/journal/actions";
import { localToday } from "@/app/journal/_lib/dates";
import { PlusIcon } from "./icons";

export function NewEntryButton({
  journalId,
  className = "",
  label = "New entry",
}: {
  journalId: string;
  className?: string;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => createEntryAction(journalId, localToday()))}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-60 ${className}`}
    >
      <PlusIcon className="h-4 w-4" />
      {pending ? "Opening…" : label}
    </button>
  );
}

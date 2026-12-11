"use client";

import { useEffect, useState, useTransition } from "react";
import { createJournalAction, deleteJournalAction, renameJournalAction } from "@/app/journal/actions";
import { MAX_JOURNAL_NAME, type JournalSummary } from "@/app/journal/_lib/journals";
import { PlusIcon, TrashIcon } from "./icons";

export function JournalSettings({ journals }: { journals: JournalSummary[] }) {
  const defaultName = journals.find((j) => j.isDefault)?.name ?? "the default journal";
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-paper">
      <ul className="divide-y divide-line">
        {journals.map((j) => (
          <li key={j.id}>
            <JournalRow journal={j} defaultName={defaultName} />
          </li>
        ))}
      </ul>
      <NewJournalForm />
    </div>
  );
}

function JournalRow({ journal, defaultName }: { journal: JournalSummary; defaultName: string }) {
  const [name, setName] = useState(journal.name);
  const [, startTransition] = useTransition();
  useEffect(() => setName(journal.name), [journal.name]);

  function commit() {
    const trimmed = name.trim();
    if (!trimmed) return setName(journal.name);
    if (trimmed !== journal.name) startTransition(() => renameJournalAction(journal.id, trimmed));
  }

  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <input
        value={name}
        maxLength={MAX_JOURNAL_NAME}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setName(journal.name);
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
          }
        }}
        aria-label={`Rename ${journal.name}`}
        className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium text-ink transition hover:border-line focus:border-muted focus:bg-canvas focus:outline-none"
      />
      <span className="shrink-0 text-xs text-muted">
        {journal.entryCount} {journal.entryCount === 1 ? "entry" : "entries"}
      </span>
      {journal.isDefault ? (
        <span className="w-[7.5rem] shrink-0 text-right text-xs text-muted">Default</span>
      ) : (
        <DeleteJournalButton journal={journal} defaultName={defaultName} />
      )}
    </div>
  );
}

function DeleteJournalButton({ journal, defaultName }: { journal: JournalSummary; defaultName: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <div className="flex w-[7.5rem] shrink-0 justify-end">
      {armed ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => deleteJournalAction(journal.id))}
          title={journal.entryCount ? `Its entries move to ${defaultName}` : undefined}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Delete journal?"}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setArmed(true)}
          aria-label={`Delete ${journal.name}`}
          title="Delete journal"
          className="rounded-lg p-2 text-muted transition hover:bg-canvas/60 hover:text-ink"
        >
          <TrashIcon className="h-[18px] w-[18px]" />
        </button>
      )}
    </div>
  );
}

function NewJournalForm() {
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (trimmed) startTransition(() => createJournalAction(trimmed));
      }}
      className="flex items-center gap-2 border-t border-line bg-canvas/40 px-5 py-3"
    >
      <PlusIcon className="h-4 w-4 shrink-0 text-muted" />
      <input
        value={name}
        maxLength={MAX_JOURNAL_NAME}
        onChange={(e) => setName(e.target.value)}
        placeholder="New journal, e.g. Happiness"
        aria-label="New journal name"
        className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-sm text-ink placeholder:text-muted focus:outline-none"
      />
      <button
        type="submit"
        disabled={!name.trim() || pending}
        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create"}
      </button>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { createJournalAction, openJournalAction } from "@/app/journal/actions";
import { MAX_JOURNAL_NAME, type JournalSummary } from "@/app/journal/_lib/journals";
import { CheckIcon, ChevronDownIcon, PlusIcon } from "./icons";

/** Picks which journal the sidebar shows, and creates new ones. */
export function JournalSwitcher({ journals, currentId }: { journals: JournalSummary[]; currentId: string }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const current = journals.find((j) => j.id === currentId) ?? journals[0];

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    setAdding(false);
    setName("");
  }

  function pick(id: string) {
    close();
    if (id !== currentId) startTransition(() => openJournalAction(id));
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    close();
    startTransition(() => createJournalAction(trimmed));
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-canvas/60 px-3 py-2 text-left text-sm transition hover:border-muted"
      >
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Journal</span>
          <span className={`block truncate font-medium text-ink ${pending ? "opacity-60" : ""}`}>{current?.name}</span>
        </span>
        <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-surface shadow-[0_18px_50px_-20px_rgba(0,0,0,0.6)]"
        >
          <ul className="max-h-72 overflow-y-auto py-1">
            {journals.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={j.id === currentId}
                  onClick={() => pick(j.id)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition hover:bg-paper"
                >
                  <CheckIcon className={`h-4 w-4 shrink-0 text-accent ${j.id === currentId ? "" : "invisible"}`} />
                  <span className="min-w-0 flex-1 truncate text-ink">{j.name}</span>
                  <span className="shrink-0 text-xs text-muted">{j.entryCount}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-1">
            {adding ? (
              <form onSubmit={create} className="flex items-center gap-1.5 p-1">
                <input
                  autoFocus
                  value={name}
                  maxLength={MAX_JOURNAL_NAME}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Courage"
                  aria-label="New journal name"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-sm text-ink placeholder:text-muted focus:border-muted focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50"
                >
                  Create
                </button>
              </form>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => setAdding(true)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-muted transition hover:bg-paper hover:text-ink"
              >
                <PlusIcon className="h-4 w-4" />
                New journal
              </button>
            )}
            <Link
              href="/journal/settings#journals"
              role="menuitem"
              onClick={close}
              className="block rounded-lg px-2 py-2 pl-8 text-sm text-muted transition hover:bg-paper hover:text-ink"
            >
              Manage journals
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

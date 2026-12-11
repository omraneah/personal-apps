"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { dayOfMonth, formatMonth, formatWeekdayShort, monthKey } from "@/app/journal/_lib/dates";
import type { JournalSummary } from "@/app/journal/_lib/journals";
import type { CurrentUser } from "@/app/journal/_lib/session";
import { CloseIcon, JournalMark, SearchIcon, SettingsIcon, SidebarIcon } from "./icons";
import { JournalSwitcher } from "./journal-switcher";
import { NewEntryButton } from "./new-entry-button";

export type SidebarEntry = { id: string; journalId: string; title: string; entryDate: string; preview: string };

export function Sidebar({
  user,
  journals,
  activeJournalId,
  entries,
  onCollapse,
}: {
  user: CurrentUser;
  journals: JournalSummary[];
  /** The saved choice; an open entry's own journal takes precedence. */
  activeJournalId: string;
  /** Entries of every journal. */
  entries: SidebarEntry[];
  onCollapse: () => void;
}) {
  const pathname = usePathname();
  const activeId = pathname.startsWith("/journal/entries/") ? pathname.split("/")[3] : null;
  const journalId = entries.find((e) => e.id === activeId)?.journalId ?? activeJournalId;
  const journalEntries = useMemo(() => entries.filter((e) => e.journalId === journalId), [entries, journalId]);
  const { query, setQuery, results, searching } = useSearch(journalId);
  const shown = results ?? journalEntries;

  return (
    <>
      <div className="flex items-center justify-between px-5 pt-5">
        <Link href="/journal/entries" className="flex items-center gap-2.5 text-ink">
          <JournalMark className="h-5 w-5 text-accent" />
          <span className="font-writing text-xl tracking-tight">Journal</span>
        </Link>
        <div className="flex items-center">
          <Link
            href="/journal/settings"
            aria-label="Settings"
            className={`rounded-lg p-2 transition hover:bg-paper hover:text-ink ${pathname === "/journal/settings" ? "bg-paper text-ink" : "text-muted"}`}
          >
            <SettingsIcon className="h-[18px] w-[18px]" />
          </Link>
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Hide sidebar"
            title="Hide sidebar (⌘.)"
            className="hidden rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink md:block"
          >
            <SidebarIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <div className="space-y-3 px-5 pt-5">
        <JournalSwitcher journals={journals} currentId={journalId} />
        <NewEntryButton journalId={journalId} className="w-full" />
      </div>

      <div className="px-5 pt-4">
        <label className="flex items-center gap-2 rounded-xl border border-line bg-canvas/60 px-3 py-2 text-sm focus-within:border-muted">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search entries"
            className="w-full bg-transparent text-ink placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-muted hover:text-ink">
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4" aria-label="Entries">
        {results && (
          <p className="px-2 pb-2 text-xs text-muted">
            {searching ? "Searching…" : `${results.length} ${results.length === 1 ? "match" : "matches"}`}
          </p>
        )}
        {shown.length === 0 && !results ? (
          <p className="px-2 py-6 text-sm leading-relaxed text-muted">
            No entries yet. Your first page is one click away.
          </p>
        ) : (
          <EntryGroups entries={shown} activeId={activeId} />
        )}
      </nav>

      <Link
        href="/journal/settings"
        className="flex items-center gap-3 border-t border-line px-5 py-3.5 transition hover:bg-paper"
      >
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </Link>
    </>
  );
}

function EntryGroups({ entries, activeId }: { entries: SidebarEntry[]; activeId: string | null }) {
  const groups = useMemo(() => {
    const map = new Map<string, SidebarEntry[]>();
    for (const e of entries) {
      const key = monthKey(e.entryDate);
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return [...map.values()];
  }, [entries]);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={monthKey(group[0].entryDate)}>
          <h2 className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {formatMonth(group[0].entryDate)}
          </h2>
          <ul className="space-y-0.5">
            {group.map((e) => (
              <li key={e.id}>
                <EntryRow entry={e} active={e.id === activeId} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function EntryRow({ entry, active }: { entry: SidebarEntry; active: boolean }) {
  return (
    <Link
      href={`/journal/entries/${entry.id}`}
      aria-current={active ? "page" : undefined}
      className={`group relative flex gap-3 rounded-xl px-2 py-2.5 transition ${active ? "bg-paper" : "hover:bg-paper/60"}`}
    >
      {active && <span className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-accent" />}
      <div className="w-10 shrink-0 text-center">
        <p className={`font-writing text-2xl leading-none ${active ? "text-accent" : "text-ink"}`}>
          {dayOfMonth(entry.entryDate)}
        </p>
        <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted">
          {formatWeekdayShort(entry.entryDate)}
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-medium ${entry.title ? "text-ink" : "italic text-muted"}`}>
          {entry.title || "Untitled"}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
          {entry.preview || "Nothing written yet."}
        </p>
      </div>
    </Link>
  );
}

function Avatar({ user }: { user: CurrentUser }) {
  if (user.image) {
    // eslint-disable-next-line @next/next/no-img-element -- remote Google avatar, tiny, no optimisation needed
    return <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />;
  }
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink">
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function useSearch(journalId: string) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SidebarEntry[] | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    setSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q, journal: journalId });
        const res = await fetch(`/api/journal/search?${params}`, {
          signal: controller.signal,
        });
        if (res.ok) setResults(await res.json());
      } catch {
        // aborted or offline — keep the previous results
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, journalId]);

  return { query, setQuery, results, searching };
}

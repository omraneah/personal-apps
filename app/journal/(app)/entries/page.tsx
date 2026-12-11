import type { Metadata } from "next";
import { NewEntryButton } from "@/app/journal/_components/new-entry-button";
import { JournalMark } from "@/app/journal/_components/icons";
import { activeJournalId, listJournals } from "@/app/journal/_lib/entries";
import { requireUser } from "@/app/journal/_lib/session";

export const metadata: Metadata = { title: "Entries" };

// Desktop landing pane. On mobile this route shows the entry list instead (see Shell).
export default async function EntriesPage() {
  const user = await requireUser();
  const [journals, activeId] = await Promise.all([listJournals(user.id), activeJournalId(user.id)]);
  const journal = journals.find((j) => j.id === activeId)!;
  const count = journal.entryCount;
  const firstName = user.name.split(" ")[0];
  const named = journals.length > 1 ? ` in ${journal.name}` : "";

  return (
    <div className="flex min-h-full items-center justify-center px-6 py-16">
      <div className="max-w-md text-center">
        <JournalMark className="mx-auto h-10 w-10 text-accent" />
        {journals.length > 1 && (
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">{journal.name}</p>
        )}
        <h1 className="mt-6 font-writing text-4xl tracking-tight text-ink">
          {count === 0 ? `Welcome, ${firstName}.` : `Hello again, ${firstName}.`}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {count === 0
            ? journals.length > 1
              ? "Nothing here yet. Nobody else can read it. Start with whatever is on your mind."
              : "This is your journal. Nobody else can read it. Start with whatever is on your mind."
            : `${count} ${count === 1 ? "entry" : "entries"}${named} so far. Pick one from the list, or start today’s page.`}
        </p>
        <NewEntryButton journalId={journal.id} className="mt-8 px-6 py-3" label="Write today’s entry" />
        <p className="mt-6 text-xs text-muted">
          Tip: <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px]">⌘ .</kbd> shows or
          hides the sidebar. Drag its edge to resize it.
        </p>
      </div>
    </div>
  );
}

import { Shell } from "@/app/journal/_components/shell";
import { activeJournalId, listEntries, listJournals } from "@/app/journal/_lib/entries";
import { excerpt } from "@/app/journal/_lib/markdown";
import { requireUser } from "@/app/journal/_lib/session";

export default async function JournalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [journals, activeId, rows] = await Promise.all([
    listJournals(user.id),
    activeJournalId(user.id),
    listEntries(user.id),
  ]);
  const entries = rows.map((r) => ({
    id: r.id,
    journalId: r.journalId,
    title: r.title,
    entryDate: r.entryDate,
    preview: excerpt(r.preview),
  }));

  return (
    <Shell user={user} journals={journals} activeJournalId={activeId} entries={entries}>
      {children}
    </Shell>
  );
}

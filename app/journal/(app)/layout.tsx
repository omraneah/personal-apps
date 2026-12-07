import { Shell } from "@/app/journal/_components/shell";
import { listEntries } from "@/app/journal/_lib/entries";
import { excerpt } from "@/app/journal/_lib/markdown";
import { requireUser } from "@/app/journal/_lib/session";

export default async function JournalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const rows = await listEntries(user.id);
  const entries = rows.map((r) => ({
    id: r.id,
    title: r.title,
    entryDate: r.entryDate,
    preview: excerpt(r.preview),
  }));

  return (
    <Shell user={user} entries={entries}>
      {children}
    </Shell>
  );
}

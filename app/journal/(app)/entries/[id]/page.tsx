import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { EntryEditor } from "@/app/journal/_components/entry-editor";
import { getEntry, listJournals } from "@/app/journal/_lib/entries";
import { requireUser } from "@/app/journal/_lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Shared by metadata and page so the entry is fetched once per request.
const load = cache(async (id: string) => {
  if (!UUID.test(id)) notFound();
  const user = await requireUser();
  const entry = await getEntry(user.id, id);
  if (!entry) notFound();
  return { entry, userId: user.id };
});

export async function generateMetadata({ params }: PageProps<"/journal/entries/[id]">): Promise<Metadata> {
  const { entry } = await load((await params).id);
  return { title: entry.title || "Untitled" };
}

export default async function EntryPage({ params }: PageProps<"/journal/entries/[id]">) {
  const { entry, userId } = await load((await params).id);
  const journals = await listJournals(userId);
  return (
    <EntryEditor
      key={entry.id}
      entry={{
        id: entry.id,
        journalId: entry.journalId,
        title: entry.title,
        body: entry.body,
        entryDate: entry.entryDate,
      }}
      journals={journals.map(({ id, name }) => ({ id, name }))}
    />
  );
}

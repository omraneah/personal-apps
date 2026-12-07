"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import * as entries from "@/app/journal/_lib/entries";
import { requireUser } from "@/app/journal/_lib/session";
import { FONTS, THEMES } from "@/app/journal/_lib/themes";

const id = z.uuid();
const isoDate = z.iso.date();
const MAX_BODY_CHARS = 500_000;

export async function createEntryAction(localDate: string): Promise<void> {
  const user = await requireUser();
  const newId = await entries.createEntry(user.id, isoDate.parse(localDate));
  redirect(`/journal/entries/${newId}`);
}

const patchSchema = z
  .object({
    title: z.string().max(300),
    body: z.string().max(MAX_BODY_CHARS),
    entryDate: isoDate,
  })
  .partial();

export async function saveEntryAction(
  entryId: string,
  patch: z.input<typeof patchSchema>,
): Promise<{ ok: true; savedAt: string } | { ok: false }> {
  const user = await requireUser();
  const savedAt = await entries.updateEntry(user.id, id.parse(entryId), patchSchema.parse(patch));
  if (!savedAt) return { ok: false };
  refresh(); // keep the sidebar (titles, previews, dates) in step with the editor
  return { ok: true, savedAt: savedAt.toISOString() };
}

export async function deleteEntryAction(entryId: string): Promise<void> {
  const user = await requireUser();
  await entries.deleteEntry(user.id, id.parse(entryId));
  redirect("/journal/entries");
}

const themeIds = THEMES.map((t) => t.id) as [string, ...string[]];
const fontIds = FONTS.map((f) => f.id) as [string, ...string[]];
const prefsSchema = z
  .object({ theme: z.enum(themeIds), font: z.enum(fontIds) })
  .partial();

export async function savePreferencesAction(patch: z.input<typeof prefsSchema>): Promise<void> {
  const user = await requireUser();
  const parsed = prefsSchema.parse(patch) as Partial<entries.Preferences>;
  await entries.savePreferences(user.id, parsed);
  refresh();
}

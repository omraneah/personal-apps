import "server-only";
import { cache } from "react";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "./db";
import { entry, journal, preference, type Entry } from "./db/schema";
import { DEFAULT_JOURNAL_NAME, type JournalSummary } from "./journals";
import {
  DEFAULT_FONT,
  DEFAULT_THEME,
  isFontId,
  isThemeId,
  type FontId,
  type ThemeId,
} from "./themes";

// Data access layer. Every query is scoped by the owner's userId — callers pass the
// id from `requireUser()`, never from the client.

// ── Journals ──────────────────────────────────────────────────────────────────


/**
 * The user's journals, default first, then oldest first. Creates the default journal
 * on first use, so every user always has one. Deduplicated per request.
 */
export const listJournals = cache(async (userId: string): Promise<JournalSummary[]> => {
  const read = () =>
    db()
      .select({
        id: journal.id,
        name: journal.name,
        isDefault: journal.isDefault,
        entryCount: count(entry.id),
      })
      .from(journal)
      .leftJoin(entry, eq(entry.journalId, journal.id))
      .where(eq(journal.userId, userId))
      .groupBy(journal.id)
      .orderBy(desc(journal.isDefault), asc(journal.createdAt));

  const rows = await read();
  if (rows.some((j) => j.isDefault)) return rows;
  // The partial unique index makes a concurrent second insert a no-op.
  await db()
    .insert(journal)
    .values({ userId, name: DEFAULT_JOURNAL_NAME, isDefault: true })
    .onConflictDoNothing();
  return read();
});

export async function defaultJournalId(userId: string): Promise<string> {
  const journals = await listJournals(userId);
  return journals.find((j) => j.isDefault)!.id;
}

/** The journal the sidebar opens on: the saved choice if it still exists, else the default. */
export async function activeJournalId(userId: string): Promise<string> {
  const [journals, [pref]] = await Promise.all([
    listJournals(userId),
    db()
      .select({ id: preference.activeJournalId })
      .from(preference)
      .where(eq(preference.userId, userId))
      .limit(1),
  ]);
  return journals.find((j) => j.id === pref?.id)?.id ?? journals.find((j) => j.isDefault)!.id;
}

async function ownsJournal(userId: string, journalId: string): Promise<boolean> {
  const [row] = await db()
    .select({ id: journal.id })
    .from(journal)
    .where(and(eq(journal.id, journalId), eq(journal.userId, userId)))
    .limit(1);
  return Boolean(row);
}

export async function createJournal(userId: string, name: string): Promise<string> {
  const [row] = await db().insert(journal).values({ userId, name }).returning({ id: journal.id });
  return row.id;
}

export async function renameJournal(userId: string, journalId: string, name: string): Promise<void> {
  await db()
    .update(journal)
    .set({ name })
    .where(and(eq(journal.id, journalId), eq(journal.userId, userId)));
}

/**
 * Deletes a journal. Its entries move to the default journal, so nothing written is lost.
 * The default journal can't be deleted.
 */
export async function deleteJournal(userId: string, journalId: string): Promise<boolean> {
  const fallbackId = await defaultJournalId(userId);
  if (journalId === fallbackId) return false;
  return db().transaction(async (tx) => {
    const [target] = await tx
      .select({ id: journal.id })
      .from(journal)
      .where(and(eq(journal.id, journalId), eq(journal.userId, userId), eq(journal.isDefault, false)))
      .limit(1);
    if (!target) return false;
    await tx
      .update(entry)
      .set({ journalId: fallbackId })
      .where(and(eq(entry.journalId, journalId), eq(entry.userId, userId)));
    await tx.delete(journal).where(and(eq(journal.id, journalId), eq(journal.userId, userId)));
    return true;
  });
}

// ── Entries ───────────────────────────────────────────────────────────────────

export type EntrySummary = Pick<Entry, "id" | "journalId" | "title" | "entryDate" | "updatedAt"> & {
  preview: string;
};

const PREVIEW_CHARS = 400;

/**
 * Entries across all journals, or one journal's. Deduplicated per request: the layout
 * and the index page both read the list.
 */
export const listEntries = cache(
  async (userId: string, journalId?: string, query?: string): Promise<EntrySummary[]> => {
    const term = query?.trim();
    const conditions = [eq(entry.userId, userId)];
    if (journalId) conditions.push(eq(entry.journalId, journalId));
    if (term) {
      conditions.push(or(ilike(entry.title, likePattern(term)), ilike(entry.body, likePattern(term)))!);
    }

    return db()
      .select({
        id: entry.id,
        journalId: entry.journalId,
        title: entry.title,
        entryDate: entry.entryDate,
        updatedAt: entry.updatedAt,
        preview: sql<string>`left(${entry.body}, ${PREVIEW_CHARS})`,
      })
      .from(entry)
      .where(and(...conditions))
      .orderBy(desc(entry.entryDate), desc(entry.createdAt));
  },
);

export async function getEntry(userId: string, id: string): Promise<Entry | null> {
  const [row] = await db()
    .select()
    .from(entry)
    .where(and(eq(entry.id, id), eq(entry.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function latestEntryId(userId: string): Promise<string | null> {
  const [row] = await db()
    .select({ id: entry.id })
    .from(entry)
    .where(eq(entry.userId, userId))
    .orderBy(desc(entry.entryDate), desc(entry.createdAt))
    .limit(1);
  return row?.id ?? null;
}

/**
 * Opens a blank entry for the day in a journal, reusing an untouched one so repeat clicks
 * don't pile up empties. Returns null if the journal isn't the user's.
 */
export async function createEntry(userId: string, journalId: string, entryDate: string): Promise<string | null> {
  if (!(await ownsJournal(userId, journalId))) return null;
  const [blank] = await db()
    .select({ id: entry.id })
    .from(entry)
    .where(
      and(
        eq(entry.userId, userId),
        eq(entry.journalId, journalId),
        eq(entry.entryDate, entryDate),
        eq(entry.title, ""),
        eq(entry.body, ""),
      ),
    )
    .limit(1);
  if (blank) return blank.id;

  const [row] = await db()
    .insert(entry)
    .values({ userId, journalId, entryDate })
    .returning({ id: entry.id });
  return row.id;
}

export async function updateEntry(
  userId: string,
  id: string,
  patch: { title?: string; body?: string; entryDate?: string },
): Promise<Date | null> {
  const [row] = await db()
    .update(entry)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(entry.id, id), eq(entry.userId, userId)))
    .returning({ updatedAt: entry.updatedAt });
  return row?.updatedAt ?? null;
}

/** Moves an entry to another of the user's journals. */
export async function moveEntry(userId: string, id: string, journalId: string): Promise<boolean> {
  if (!(await ownsJournal(userId, journalId))) return false;
  const [row] = await db()
    .update(entry)
    .set({ journalId, updatedAt: new Date() })
    .where(and(eq(entry.id, id), eq(entry.userId, userId)))
    .returning({ id: entry.id });
  return Boolean(row);
}

export async function deleteEntry(userId: string, id: string): Promise<void> {
  await db().delete(entry).where(and(eq(entry.id, id), eq(entry.userId, userId)));
}

export async function allEntries(userId: string): Promise<Entry[]> {
  return db()
    .select()
    .from(entry)
    .where(eq(entry.userId, userId))
    .orderBy(desc(entry.entryDate), desc(entry.createdAt));
}

// ── Preferences ───────────────────────────────────────────────────────────────

export type Preferences = { theme: ThemeId; font: FontId };

export async function getPreferences(userId: string): Promise<Preferences> {
  const [row] = await db()
    .select({ theme: preference.theme, font: preference.font })
    .from(preference)
    .where(eq(preference.userId, userId))
    .limit(1);
  return {
    theme: isThemeId(row?.theme) ? row.theme : DEFAULT_THEME,
    font: isFontId(row?.font) ? row.font : DEFAULT_FONT,
  };
}

export async function savePreferences(userId: string, patch: Partial<Preferences>): Promise<void> {
  await db()
    .insert(preference)
    .values({ userId, ...patch })
    .onConflictDoUpdate({
      target: preference.userId,
      set: { ...patch, updatedAt: new Date() },
    });
}

/** Remembers which journal the sidebar shows. Ignores journals the user doesn't own. */
export async function setActiveJournal(userId: string, journalId: string): Promise<boolean> {
  if (!(await ownsJournal(userId, journalId))) return false;
  await db()
    .insert(preference)
    .values({ userId, activeJournalId: journalId })
    .onConflictDoUpdate({
      target: preference.userId,
      set: { activeJournalId: journalId, updatedAt: new Date() },
    });
  return true;
}

function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

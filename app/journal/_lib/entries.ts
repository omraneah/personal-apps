import "server-only";
import { cache } from "react";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "./db";
import { entry, preference, type Entry } from "./db/schema";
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

export type EntrySummary = Pick<Entry, "id" | "title" | "entryDate" | "updatedAt"> & {
  preview: string;
};

const PREVIEW_CHARS = 400;

/** Deduplicated per request: the layout and the index page both read the list. */
export const listEntries = cache(async (userId: string, query?: string): Promise<EntrySummary[]> => {
  const term = query?.trim();
  const ownedBy = eq(entry.userId, userId);
  const where = term
    ? and(ownedBy, or(ilike(entry.title, likePattern(term)), ilike(entry.body, likePattern(term))))
    : ownedBy;

  return db()
    .select({
      id: entry.id,
      title: entry.title,
      entryDate: entry.entryDate,
      updatedAt: entry.updatedAt,
      preview: sql<string>`left(${entry.body}, ${PREVIEW_CHARS})`,
    })
    .from(entry)
    .where(where)
    .orderBy(desc(entry.entryDate), desc(entry.createdAt));
});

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

/** Opens a blank entry for the day, reusing an untouched one so repeat clicks don't pile up empties. */
export async function createEntry(userId: string, entryDate: string): Promise<string> {
  const [blank] = await db()
    .select({ id: entry.id })
    .from(entry)
    .where(
      and(
        eq(entry.userId, userId),
        eq(entry.entryDate, entryDate),
        eq(entry.title, ""),
        eq(entry.body, ""),
      ),
    )
    .limit(1);
  if (blank) return blank.id;

  const [row] = await db()
    .insert(entry)
    .values({ userId, entryDate })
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

function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

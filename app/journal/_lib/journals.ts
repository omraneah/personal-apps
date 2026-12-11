// Shared by server and client code.

export const DEFAULT_JOURNAL_NAME = "Journal";
export const MAX_JOURNAL_NAME = 60;

export type JournalSummary = { id: string; name: string; isDefault: boolean; entryCount: number };

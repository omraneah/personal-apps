/**
 * Two languages: English and Arabic. Text that data carries (lesson summaries, maqam notes…)
 * is a Localized pair; component copy lives next to its component, keyed by Locale.
 */

export type Locale = "en" | "ar";

export type Localized = Readonly<Record<Locale, string>>;

/** Things with an English (transliterated) name and an Arabic one: maqamat, ajnas, iqa'at. */
export interface Named {
  name: string;
  arabic: string;
}

export const nameIn = (thing: Named, locale: Locale): string => (locale === "ar" ? thing.arabic : thing.name);

/** The other name, shown small beside the main one. */
export const otherName = (thing: Named, locale: Locale): string => (locale === "ar" ? thing.name : thing.arabic);

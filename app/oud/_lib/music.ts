/**
 * Music model: notes, the oud's tuning, and where notes sit on its neck.
 * Pure data and functions: no React, no audio.
 *
 * Pitch is counted in semitones above C0, so Do4 (C4) = 48 and La4 (A4) = 57.
 * Quarter-tones are half-semitones: Mi half-flat 3 = 39.5.
 */
import type { Locale } from "./i18n";

export type Letter = "C" | "D" | "E" | "F" | "G" | "A" | "B";
export type Accidental = "natural" | "flat" | "sharp" | "halfFlat";
export type NameStyle = "solfege" | "letters";

export interface Note {
  letter: Letter;
  accidental: Accidental;
  octave: number;
}

const LETTER_SEMITONE: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL_SHIFT: Record<Accidental, number> = { natural: 0, flat: -1, sharp: 1, halfFlat: -0.5 };
const SOLFEGE: Record<Locale, Record<Letter, string>> = {
  en: { C: "Do", D: "Ré", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" },
  ar: { C: "دو", D: "ري", E: "مي", F: "فا", G: "صول", A: "لا", B: "سي" },
};
const ACCIDENTAL_WORD: Record<Locale, Record<Accidental, string>> = {
  en: { natural: "", flat: " flat", sharp: " sharp", halfFlat: " half-flat" },
  ar: { natural: "", flat: " بيمول", sharp: " دييز", halfFlat: " نصف بيمول" },
};

const SPEC = /^([A-G])(b|#|~)?(\d)$/;

/** Compact spelling: "D3", "Eb3", "F#3", "E~3" (~ marks a half-flat). */
export function note(spec: string): Note {
  const match = SPEC.exec(spec);
  if (!match) throw new Error(`Unreadable note: ${spec}`);
  const [, letter, mark, octave] = match;
  const accidental: Accidental =
    mark === "b" ? "flat" : mark === "#" ? "sharp" : mark === "~" ? "halfFlat" : "natural";
  return { letter: letter as Letter, accidental, octave: Number(octave) };
}

export const notes = (specs: string): Note[] => specs.trim().split(/\s+/).map(note);

export const pitchOf = (n: Note): number =>
  n.octave * 12 + LETTER_SEMITONE[n.letter] + ACCIDENTAL_SHIFT[n.accidental];

export const pitchClass = (pitch: number): number => ((pitch % 12) + 12) % 12;

export const frequencyOf = (pitch: number): number => 440 * 2 ** ((pitch - 57) / 12);

export const transpose = (n: Note, octaves: number): Note => ({ ...n, octave: n.octave + octaves });

/** The name without its accidental, which is drawn separately: the half-flat has no glyph every font carries. */
export const baseName = (n: Note, style: NameStyle, locale: Locale = "en"): string =>
  style === "solfege" ? SOLFEGE[locale][n.letter] : n.letter;

/** Plain-text name for tooltips and screen readers, e.g. "Mi half-flat", "مي نصف بيمول". */
export const spokenName = (n: Note, style: NameStyle, locale: Locale = "en"): string =>
  baseName(n, style, locale) + ACCIDENTAL_WORD[locale][n.accidental];

/** Arabic solfège reads right to left; letter names and Latin solfège read left to right. */
export const namesRunRtl = (style: NameStyle, locale: Locale): boolean => style === "solfege" && locale === "ar";

const CHROMATIC = notes("C0 Db0 D0 Eb0 E0 F0 F#0 G0 Ab0 A0 Bb0 B0");

/** Everyday spelling of a semitone pitch, for neck positions no maqam has named. */
export function spell(pitch: number): Note {
  const whole = Math.round(pitch);
  return transpose(CHROMATIC[pitchClass(whole)], Math.floor(whole / 12));
}

// ── The oud ─────────────────────────────────────────────────────────────────

export type CourseNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface Course {
  number: CourseNumber;
  open: Note;
  doubled: boolean;
}

/** Arabic tuning, highest course first. Courses 1–5 are string pairs; course 6 is a single bass string. */
export const COURSES: readonly Course[] = [
  { number: 1, open: note("C4"), doubled: true },
  { number: 2, open: note("G3"), doubled: true },
  { number: 3, open: note("D3"), doubled: true },
  { number: 4, open: note("A2"), doubled: true },
  { number: 5, open: note("F2"), doubled: true },
  { number: 6, open: note("C2"), doubled: false },
];

export const courseOf = (n: CourseNumber): Course => COURSES[n - 1];

/** Semitones of fingerboard the neck view draws past the nut. */
export const NECK_SPAN = 7;

/** How far a course is fingered before the next course up takes over, in first position. */
const FIRST_POSITION_REACH = 4.5;

/** A spot on the neck: a course, and how many semitones above its open note. */
export interface Position {
  course: CourseNumber;
  offset: number;
}

export const positionKey = (p: Position): string => `${p.course}:${p.offset}`;

export const samePosition = (a: Position | null | undefined, b: Position | null | undefined): boolean =>
  !!a && !!b && a.course === b.course && a.offset === b.offset;

export const pitchAt = (p: Position): number => pitchOf(courseOf(p.course).open) + p.offset;

/** Where a pitch is played in first position: the highest course that reaches it, so open courses win. */
export function firstPosition(pitch: number): Position | null {
  for (const course of COURSES) {
    const offset = pitch - pitchOf(course.open);
    const reach = course.number === 1 ? NECK_SPAN : FIRST_POSITION_REACH;
    if (offset >= 0 && offset <= reach) return { course: course.number, offset };
  }
  return null;
}

export type Finger = 0 | 1 | 2 | 3 | 4;

/** Suggested left-hand finger in first position (0 = open course). A teacher may adjust these. */
export function fingerFor(offset: number): Finger {
  if (offset === 0) return 0;
  if (offset <= 2) return 1;
  if (offset <= 3.5) return 2;
  if (offset <= 4.5) return 3;
  return 4;
}

/** How far along the drawn neck an offset sits (0 = nut, 1 = NECK_SPAN). Spacing shrinks toward the body. */
export const neckFraction = (offset: number): number =>
  (1 - 2 ** (-offset / 12)) / (1 - 2 ** (-NECK_SPAN / 12));

const IN_TONES: Record<string, string> = { "0.5": "¼", "1": "½", "1.5": "¾", "2": "1", "2.5": "1¼", "3": "1½" };

/** An interval in tones, the way maqam theory counts it: 1.5 semitones → "¾". */
export const inTones = (semitones: number): string => IN_TONES[String(semitones)] ?? String(semitones / 2);

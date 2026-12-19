/**
 * Maqamat and ajnas: the modes, the building blocks they are stacked from,
 * and how each note relates to that structure (which the neck colours by).
 */
import type { Locale, Localized } from "./i18n";
import { firstPosition, notes, pitchClass, pitchOf, transpose, type Note, type Position } from "./music";

export type MaqamId = "ajam" | "nahawand" | "hijaz" | "bayati" | "rast";

/** A jins placed inside a maqam, starting on a scale degree (0 = tonic). */
export interface JinsPlacement {
  name: string;
  degree: number;
}

export interface Maqam {
  id: MaqamId;
  name: string;
  arabic: string;
  /** Tonic to octave. */
  ascending: Note[];
  /** Octave to tonic, only when the way down differs. */
  descending?: Note[];
  lower: JinsPlacement;
  /** Starts on the ghammaz, the maqam's pivot note. */
  upper: JinsPlacement;
  feel: Localized;
  points: Localized[];
}

/** Ordered for learning: no quarter-tones first, then the wide Hijaz step, then half-flats. */
export const MAQAMAT: readonly Maqam[] = [
  {
    id: "ajam",
    name: "Ajam",
    arabic: "عجم",
    ascending: notes("C3 D3 E3 F3 G3 A3 B3 C4"),
    lower: { name: "Ajam", degree: 0 },
    upper: { name: "Ajam", degree: 4 },
    feel: {
      en: "Bright and open: the same shape as the Western major scale.",
      ar: "مشرق ومنفتح: له شكل السلّم الكبير الغربي نفسه.",
    },
    points: [
      {
        en: "No quarter-tones, so it's the easiest first map.",
        ar: "لا أرباع صوت فيه، لذا هو أسهل خريطة للبداية.",
      },
      {
        en: "Half-steps sit between Mi–Fa and Si–Do; everything else is a whole tone.",
        ar: "أنصاف الصوت بين مي–فا وسي–دو؛ وكل ما عداها صوت كامل.",
      },
    ],
  },
  {
    id: "nahawand",
    name: "Nahawand",
    arabic: "نهاوند",
    ascending: notes("C3 D3 Eb3 F3 G3 Ab3 B3 C4"),
    descending: notes("C4 Bb3 Ab3 G3 F3 Eb3 D3 C3"),
    lower: { name: "Nahawand", degree: 0 },
    upper: { name: "Hijaz", degree: 4 },
    feel: {
      en: "Tender and romantic; close to the Western harmonic minor.",
      ar: "رقيق ورومانسي؛ قريب من السلّم الصغير الهارموني الغربي.",
    },
    points: [
      {
        en: "Going up, the upper jins is Hijaz on Sol (Si natural).",
        ar: "في الصعود، الجنس الأعلى حجاز على صول (سي طبيعية).",
      },
      {
        en: "Coming down, it usually relaxes to Kurd on Sol (Si♭).",
        ar: "في النزول، يرتاح غالبًا إلى كرد على صول (سي♭).",
      },
    ],
  },
  {
    id: "hijaz",
    name: "Hijaz",
    arabic: "حجاز",
    ascending: notes("D3 Eb3 F#3 G3 A3 Bb3 C4 D4"),
    lower: { name: "Hijaz", degree: 0 },
    upper: { name: "Nahawand", degree: 3 },
    feel: {
      en: "The step of a tone and a half, Mi♭ to Fa♯, is its signature sound.",
      ar: "بُعد الصوت والنصف، من مي♭ إلى فا♯، هو بصمته.",
    },
    points: [
      {
        en: "Upper jins here is Nahawand on Sol. Rast on Sol (Si half-flat) is just as common.",
        ar: "الجنس الأعلى هنا نهاوند على صول، وراست على صول (سي نصف بيمول) شائع بالقدر نفسه.",
      },
      {
        en: "Fa♯ pulls strongly up to Sol, the ghammaz.",
        ar: "فا♯ تنجذب بقوة صعودًا إلى صول، الغمّاز.",
      },
    ],
  },
  {
    id: "bayati",
    name: "Bayati",
    arabic: "بياتي",
    ascending: notes("D3 E~3 F3 G3 A3 Bb3 C4 D4"),
    lower: { name: "Bayati", degree: 0 },
    upper: { name: "Nahawand", degree: 3 },
    feel: {
      en: "Warm and earthy; one of the most played maqamat in Arabic music.",
      ar: "دافئ وترابي؛ من أكثر المقامات عزفًا في الموسيقى العربية.",
    },
    points: [
      {
        en: "Your first quarter-tone: Mi half-flat, between Mi♭ and Mi.",
        ar: "أول ربع صوت لك: مي نصف بيمول، بين مي♭ ومي.",
      },
      {
        en: "Melodies love to circle Fa and Sol, then sink back to Ré.",
        ar: "تحب الألحان أن تدور حول فا وصول، ثم تهبط عائدة إلى ري.",
      },
    ],
  },
  {
    id: "rast",
    name: "Rast",
    arabic: "راست",
    ascending: notes("C3 D3 E~3 F3 G3 A3 B~3 C4"),
    descending: notes("C4 Bb3 A3 G3 F3 E~3 D3 C3"),
    lower: { name: "Rast", degree: 0 },
    upper: { name: "Rast", degree: 4 },
    feel: {
      en: "Grounded and proud; often called the father of the maqamat.",
      ar: "راسخ وفخور؛ يُلقَّب غالبًا بأبي المقامات.",
    },
    points: [
      { en: "Two half-flats: Mi and Si.", ar: "نصفا بيمول: مي وسي." },
      {
        en: "Up with Si half-flat; down, Si usually drops to Si♭ (Nahawand on Sol).",
        ar: "صعودًا بسي نصف بيمول؛ ونزولًا تنخفض سي غالبًا إلى سي♭ (نهاوند على صول).",
      },
    ],
  },
];

export const maqamById = (id: string): Maqam | undefined => MAQAMAT.find((m) => m.id === id);

export interface Jins {
  name: string;
  arabic: string;
  /** Intervals in semitones, lowest first. */
  steps: number[];
}

/** The common building blocks. Most of the repertoire is stacked from these. */
export const AJNAS: readonly Jins[] = [
  { name: "Ajam", arabic: "عجم", steps: [2, 2, 1] },
  { name: "Nahawand", arabic: "نهاوند", steps: [2, 1, 2] },
  { name: "Kurd", arabic: "كرد", steps: [1, 2, 2] },
  { name: "Hijaz", arabic: "حجاز", steps: [1, 3, 1] },
  { name: "Rast", arabic: "راست", steps: [2, 1.5, 1.5] },
  { name: "Bayati", arabic: "بياتي", steps: [1.5, 1.5, 2] },
  { name: "Sikah", arabic: "سيكاه", steps: [1.5, 2] },
  { name: "Saba", arabic: "صبا", steps: [1.5, 1.5, 1] },
];

/** A jins's name in the reader's language: maqamat name their ajnas in English. */
export const jinsName = (name: string, locale: Locale): string =>
  locale === "ar" ? (AJNAS.find((j) => j.name === name)?.arabic ?? name) : name;

// ── Structure ───────────────────────────────────────────────────────────────

/** A note's role in its maqam. */
export type Tone = "tonic" | "lower" | "upper" | "pivot" | "plain";

export function toneOfDegree(m: Maqam, degree: number): Tone {
  if (degree === 0 || degree === 7) return "tonic";
  if (degree < m.upper.degree) return "lower";
  if (degree === m.upper.degree) return "pivot";
  return "upper";
}

const samePitchClass = (a: Note, b: Note) => pitchClass(pitchOf(a)) === pitchClass(pitchOf(b));

/** The note's role; `variant` marks notes heard only on the way down. */
export function toneOf(m: Maqam, n: Note): { tone: Tone; variant: boolean } {
  const up = m.ascending.findIndex((a) => samePitchClass(a, n));
  if (up >= 0) return { tone: toneOfDegree(m, up), variant: false };
  const down = m.descending?.findIndex((d) => samePitchClass(d, n)) ?? -1;
  if (down >= 0) return { tone: toneOfDegree(m, 7 - down), variant: true };
  return { tone: "plain", variant: false };
}

/** Notes of the way down that the way up doesn't use. */
export const descendingOnly = (m: Maqam): Note[] =>
  (m.descending ?? []).filter((d) => !m.ascending.some((a) => samePitchClass(a, d)));

export interface NeckMark {
  position: Position;
  note: Note;
  tone: Tone;
  /** Heard only on the way down. */
  variant?: boolean;
  /** Outside the tonic-to-octave core. */
  soft?: boolean;
}

const LOWEST = 24; // C2, the open bass course
const HIGHEST = 55; // G4, the end of the drawn neck on course 1

/** Every place the maqam's notes fall in first position, across the oud's whole range. */
export function maqamMarks(m: Maqam): NeckMark[] {
  const tonic = pitchOf(m.ascending[0]);
  const sources = [...m.ascending.slice(0, 7), ...descendingOnly(m)];
  const marks: NeckMark[] = [];
  for (const source of sources) {
    const { tone, variant } = toneOf(m, source);
    for (let shift = -2; shift <= 2; shift++) {
      const n = transpose(source, shift);
      const pitch = pitchOf(n);
      if (pitch < LOWEST || pitch > HIGHEST) continue;
      const position = firstPosition(pitch);
      if (!position) continue;
      marks.push({ position, note: n, tone, variant, soft: pitch < tonic || pitch > tonic + 12 });
    }
  }
  return marks;
}

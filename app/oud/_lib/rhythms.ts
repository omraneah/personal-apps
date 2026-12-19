/**
 * Iqa'at: rhythmic cycles of dum (low), tak (high) and rests.
 * Each step is one subdivision; `stepsPerBeat` says how many make a beat.
 */
import type { Locale, Localized } from "./i18n";

export type Hit = "dum" | "tak" | "rest";

export interface Iqa {
  id: string;
  name: string;
  arabic: string;
  meter: string;
  stepsPerBeat: number;
  bpm: number;
  pattern: Hit[];
  feel: Localized;
}

const HITS: Record<string, Hit> = { D: "dum", T: "tak", "-": "rest" };
const pattern = (spec: string): Hit[] => spec.split(" ").map((s) => HITS[s]);

export const IQAAT: readonly Iqa[] = [
  {
    id: "maqsum",
    name: "Maqsum",
    arabic: "مقسوم",
    meter: "4/4",
    stepsPerBeat: 2,
    bpm: 92,
    pattern: pattern("D T - T D - T -"),
    feel: {
      en: "The everyday rhythm of Arabic song. Learn this one first.",
      ar: "الإيقاع اليومي للأغنية العربية. تعلّمه أولًا.",
    },
  },
  {
    id: "baladi",
    name: "Baladi",
    arabic: "بلدي",
    meter: "4/4",
    stepsPerBeat: 2,
    bpm: 92,
    pattern: pattern("D D - T D - T -"),
    feel: {
      en: "Maqsum with a doubled dum up front: heavier, earthier.",
      ar: "مقسوم بدُمّين في البداية: أثقل وأكثر ترابية.",
    },
  },
  {
    id: "saidi",
    name: "Saidi",
    arabic: "صعيدي",
    meter: "4/4",
    stepsPerBeat: 2,
    bpm: 96,
    pattern: pattern("D T - D D - T -"),
    feel: {
      en: "From Upper Egypt. The doubled dum moves to the middle of the bar.",
      ar: "من صعيد مصر. ينتقل الدُّمّان إلى منتصف المازورة.",
    },
  },
  {
    id: "malfuf",
    name: "Malfuf",
    arabic: "ملفوف",
    meter: "2/4",
    stepsPerBeat: 4,
    bpm: 76,
    pattern: pattern("D - - T - - T -"),
    feel: {
      en: "Short, fast and driving; often used for entrances and transitions.",
      ar: "قصير وسريع ودافع؛ يُستعمل كثيرًا في المداخل والانتقالات.",
    },
  },
  {
    id: "samai-thaqil",
    name: "Samai Thaqil",
    arabic: "سماعي ثقيل",
    meter: "10/8",
    stepsPerBeat: 1,
    bpm: 160,
    pattern: pattern("D - - T - D D T - -"),
    feel: {
      en: "A slow 10-beat cycle: the classical Sama'i form, and the song Lamma Bada.",
      ar: "دورة بطيئة من 10 نبضات: قالب السماعي الكلاسيكي، وموشح «لمّا بدا».",
    },
  },
];

export const iqaById = (id: string): Iqa | undefined => IQAAT.find((i) => i.id === id);

export const iqaLength = (i: Iqa): number => i.pattern.length / i.stepsPerBeat;

const OFFBEATS: Record<Locale, { half: string; quarters: string[] }> = {
  en: { half: "&", quarters: ["", "e", "&", "a"] },
  ar: { half: "و", quarters: ["", "·", "و", "·"] },
};

/** What you say while counting a step: "1 & 2 &", "1 e & a", or plain numbers in 10/8. */
export function countLabel(i: Iqa, step: number, locale: Locale = "en"): string {
  const within = step % i.stepsPerBeat;
  if (within === 0) return String(step / i.stepsPerBeat + 1);
  if (i.stepsPerBeat === 2) return OFFBEATS[locale].half;
  return OFFBEATS[locale].quarters[within] ?? "";
}

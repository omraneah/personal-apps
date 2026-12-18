/**
 * Iqa'at: rhythmic cycles of dum (low), tak (high) and rests.
 * Each step is one subdivision; `stepsPerBeat` says how many make a beat.
 */

export type Hit = "dum" | "tak" | "rest";

export interface Iqa {
  id: string;
  name: string;
  arabic: string;
  meter: string;
  stepsPerBeat: number;
  bpm: number;
  pattern: Hit[];
  feel: string;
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
    feel: "The everyday rhythm of Arabic song. Learn this one first.",
  },
  {
    id: "baladi",
    name: "Baladi",
    arabic: "بلدي",
    meter: "4/4",
    stepsPerBeat: 2,
    bpm: 92,
    pattern: pattern("D D - T D - T -"),
    feel: "Maqsum with a doubled dum up front: heavier, earthier.",
  },
  {
    id: "saidi",
    name: "Saidi",
    arabic: "صعيدي",
    meter: "4/4",
    stepsPerBeat: 2,
    bpm: 96,
    pattern: pattern("D T - D D - T -"),
    feel: "From Upper Egypt. The doubled dum moves to the middle of the bar.",
  },
  {
    id: "malfuf",
    name: "Malfuf",
    arabic: "ملفوف",
    meter: "2/4",
    stepsPerBeat: 4,
    bpm: 76,
    pattern: pattern("D - - T - - T -"),
    feel: "Short, fast and driving; often used for entrances and transitions.",
  },
  {
    id: "samai-thaqil",
    name: "Samai Thaqil",
    arabic: "سماعي ثقيل",
    meter: "10/8",
    stepsPerBeat: 1,
    bpm: 160,
    pattern: pattern("D - - T - D D T - -"),
    feel: "A slow 10-beat cycle: the classical Sama'i form, and the song Lamma Bada.",
  },
];

export const iqaById = (id: string): Iqa | undefined => IQAAT.find((i) => i.id === id);

export const iqaLength = (i: Iqa): number => i.pattern.length / i.stepsPerBeat;

/** What you say while counting a step: "1 & 2 &", "1 e & a", or plain numbers in 10/8. */
export function countLabel(i: Iqa, step: number): string {
  const within = step % i.stepsPerBeat;
  if (within === 0) return String(step / i.stepsPerBeat + 1);
  if (i.stepsPerBeat === 2) return "&";
  return ["", "e", "&", "a"][within] ?? "";
}

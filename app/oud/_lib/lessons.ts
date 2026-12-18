/**
 * Play-along lessons: timed notes with their place on the neck and their risha stroke.
 * Add a lesson by appending to LESSONS; everything else derives from the notes.
 */
import { firstPosition, note, pitchOf, positionKey, type Note, type Position } from "./music";
import { maqamById, toneOf, type Maqam, type MaqamId, type NeckMark } from "./maqamat";

export const BEATS_PER_BAR = 4;

export type Stroke = "down" | "up";

export interface LessonNote {
  note: Note;
  position: Position;
  beat: number;
  beats: number;
  stroke: Stroke;
}

export type LessonGroup = "Foundations" | "Scales" | "Phrases";

export interface Lesson {
  id: string;
  group: LessonGroup;
  title: string;
  summary: string;
  maqamId?: MaqamId;
  bpm: number;
  notes: LessonNote[];
  lengthBeats: number;
  focus: string[];
}

function placed(n: Note): Position {
  const position = firstPosition(pitchOf(n));
  if (!position) throw new Error(`Out of the oud's first-position range: ${JSON.stringify(n)}`);
  return position;
}

/** The basic risha rule: down-stroke on the beat, up-stroke between beats. */
const strokeAt = (beat: number): Stroke => (Number.isInteger(beat) ? "down" : "up");

/** Reads "D3:1 E~3:.5 -:1" (note:beats; "-" is a rest; beats default to 1). */
export function phrase(spec: string): LessonNote[] {
  const out: LessonNote[] = [];
  let beat = 0;
  for (const token of spec.trim().split(/\s+/)) {
    const [name, length = "1"] = token.split(":");
    const beats = Number(length);
    if (name !== "-") {
      const n = note(name);
      out.push({ note: n, position: placed(n), beat, beats, stroke: strokeAt(beat) });
    }
    beat += beats;
  }
  return out;
}

/** Up the maqam a beat per note, back down its descending form, and rest on the tonic. */
export function scaleRun(m: Maqam): LessonNote[] {
  const down = m.descending ?? [...m.ascending].reverse();
  const path = [...m.ascending, ...down.slice(1)];
  return path.map((n, i) => ({
    note: n,
    position: placed(n),
    beat: i,
    beats: i === path.length - 1 ? 2 : 1,
    stroke: "down",
  }));
}

/** Index of the note sounding at a beat, or -1 between notes and outside the lesson. */
export function noteIndexAt(sequence: LessonNote[], beat: number): number {
  return sequence.findIndex((n) => beat >= n.beat && beat < n.beat + n.beats);
}

/** One mark per neck position the lesson uses, coloured by its maqam when it has one. */
export function lessonMarks(lesson: Lesson, maqam?: Maqam): NeckMark[] {
  const marks = new Map<string, NeckMark>();
  for (const n of lesson.notes) {
    const key = positionKey(n.position);
    if (marks.has(key)) continue;
    const tone = maqam ? toneOf(maqam, n.note).tone : "plain";
    marks.set(key, { position: n.position, note: n.note, tone });
  }
  return [...marks.values()];
}

const times = (token: string, count: number) => Array(count).fill(token).join(" ");

function requireMaqam(id: MaqamId): Maqam {
  const m = maqamById(id);
  if (!m) throw new Error(`Unknown maqam: ${id}`);
  return m;
}

type LessonSpec = Omit<Lesson, "lengthBeats">;

function lesson(spec: LessonSpec): Lesson {
  const last = spec.notes[spec.notes.length - 1];
  const end = last.beat + last.beats;
  return { ...spec, lengthBeats: Math.ceil(end / BEATS_PER_BAR) * BEATS_PER_BAR };
}

function scaleLesson(id: MaqamId, bpm: number, summary: string, focus: string[]): Lesson {
  const m = requireMaqam(id);
  return lesson({ id: `scale-${id}`, group: "Scales", title: m.name, summary, maqamId: id, bpm, notes: scaleRun(m), focus });
}

export const LESSONS: readonly Lesson[] = [
  lesson({
    id: "open-courses",
    group: "Foundations",
    title: "Open courses",
    summary: "Every course, no left hand. Down-stroke on the beat, up-stroke between.",
    bpm: 70,
    notes: phrase(
      [
        times("C4:.5", 4),
        times("G3:.5", 4),
        times("D3:.5", 4),
        times("A2:.5", 4),
        times("F2:.5", 4),
        times("C2:.5", 4),
        "F2:.5 F2:.5 A2:.5 A2:.5 D3:.5 D3:.5 G3:.5 G3:.5",
      ].join(" "),
    ),
    focus: [
      "Rest the risha on the string, then stroke: a small motion from the wrist.",
      "↓ on the beat, ↑ between beats. Keep it even.",
      "Courses 1–5 are pairs: hit both strings as one.",
    ],
  }),
  lesson({
    id: "finger-walk",
    group: "Foundations",
    title: "Finger walk",
    summary: "First fingers on courses 3 and 2: one finger per note, the open course to finish.",
    bpm: 66,
    notes: phrase("D3 E3 F3 G3 F3 E3 D3:2 G3 A3 Bb3 C4 Bb3 A3 G3:2"),
    focus: [
      "Fingertip right on the dot: on a fretless neck, the spot is the pitch.",
      "Thumb relaxed behind the neck; fingers hover close to the strings.",
      "Sol and Do are open courses: let them ring while the hand resets.",
    ],
  }),
  scaleLesson("ajam", 76, "Your first maqam: the major-scale shape, no quarter-tones.", [
    "Start on course 4 with finger 2: that's Do.",
    "Ré, Sol and Do are open courses, so half the scale is free.",
    "Hear the two half-steps: Mi→Fa and Si→Do.",
  ]),
  scaleLesson("nahawand", 72, "Same path as Ajam with three notes lowered.", [
    "Mi drops to Mi♭ and La to La♭.",
    "Up with Si natural (Hijaz on Sol), down with Si♭ (Kurd on Sol).",
    "La♭ → Si is a wide step: finger 1 to finger 3.",
  ]),
  scaleLesson("hijaz", 72, "The wide step that makes Hijaz sound like Hijaz.", [
    "Mi♭ → Fa♯ is a tone and a half: finger 1 to finger 3.",
    "Let Fa♯ lean into Sol; that pull is the Hijaz colour.",
    "Upper part here: Nahawand on Sol (Si♭).",
  ]),
  scaleLesson("bayati", 66, "Your first quarter-tone: Mi half-flat.", [
    "Mi half-flat is finger 1, halfway between Mi♭ and Mi.",
    "Sing the note first, then nudge the finger until it matches.",
    "Try Mi♭, Mi half-flat, Mi in a row to hear the in-between.",
  ]),
  scaleLesson("rast", 66, "Two half-flats: Mi and Si. The father of the maqamat.", [
    "Mi half-flat on course 3, Si half-flat on course 2.",
    "Up with Si half-flat, down with Si♭: the classic Rast turn.",
    "Intonation first, speed later.",
  ]),
  lesson({
    id: "bayati-phrase",
    group: "Phrases",
    title: "Bayati phrase",
    summary: "A short line that circles Fa and Sol, then settles on Ré.",
    maqamId: "bayati",
    bpm: 76,
    notes: phrase(
      "G3 F3:.5 G3:.5 A3 G3 " +
        "F3:.5 E~3:.5 F3:.5 G3:.5 F3 E~3 " +
        "D3:.5 E~3:.5 F3:.5 G3:.5 F3:.5 E~3:.5 D3 " +
        "E~3 F3:.5 E~3:.5 D3:2",
    ),
    focus: [
      "Circle Fa and Sol, then let the line sink home to Ré.",
      "Check the Mi half-flat every time it comes back.",
      "Comfortable? Switch the backing to Maqsum.",
    ],
  }),
  lesson({
    id: "hijaz-phrase",
    group: "Phrases",
    title: "Hijaz phrase",
    summary: "Lean into the wide step, resolve to Sol, come home to Ré.",
    maqamId: "hijaz",
    bpm: 76,
    notes: phrase(
      "D3 Eb3:.5 F#3:.5 G3:2 " +
        "A3:.5 G3:.5 F#3:.5 G3:.5 F#3 Eb3 " +
        "D3:.5 Eb3:.5 F#3:.5 G3:.5 F#3:.5 Eb3:.5 D3 " +
        "C3 Eb3 D3:2",
    ),
    focus: [
      "Hold Sol in bar 1 and let the wide step settle.",
      "Low Do in the last bar: course 4, finger 2.",
      "Then try it on Solo, with only the click.",
    ],
  }),
];

export const lessonById = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id);

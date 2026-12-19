/**
 * Play-along lessons: timed notes with their place on the neck and their risha stroke.
 * Add a lesson by appending to LESSONS; everything else derives from the notes.
 */
import type { Localized } from "./i18n";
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
  title: Localized;
  summary: Localized;
  maqamId?: MaqamId;
  bpm: number;
  notes: LessonNote[];
  lengthBeats: number;
  focus: Localized[];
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

function scaleLesson(id: MaqamId, bpm: number, summary: Localized, focus: Localized[]): Lesson {
  const m = requireMaqam(id);
  const title = { en: m.name, ar: m.arabic };
  return lesson({ id: `scale-${id}`, group: "Scales", title, summary, maqamId: id, bpm, notes: scaleRun(m), focus });
}

export const LESSONS: readonly Lesson[] = [
  lesson({
    id: "open-courses",
    group: "Foundations",
    title: { en: "Open courses", ar: "الأوتار المطلقة" },
    summary: {
      en: "Every course, no left hand. Down-stroke on the beat, up-stroke between.",
      ar: "كل الأوتار، بلا يد يسرى. ريشة نازلة على النبضة، وصاعدة بين النبضات.",
    },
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
      {
        en: "Rest the risha on the string, then stroke: a small motion from the wrist.",
        ar: "ضع الريشة على الوتر ثم اضرب: حركة صغيرة من الرسغ.",
      },
      { en: "↓ on the beat, ↑ between beats. Keep it even.", ar: "↓ على النبضة، ↑ بين النبضات. حافظ على الانتظام." },
      {
        en: "Courses 1–5 are pairs: hit both strings as one.",
        ar: "الأوتار 1–5 مزدوجة: اضرب الوترين كأنهما وتر واحد.",
      },
    ],
  }),
  lesson({
    id: "finger-walk",
    group: "Foundations",
    title: { en: "Finger walk", ar: "مشي الأصابع" },
    summary: {
      en: "First fingers on courses 3 and 2: one finger per note, the open course to finish.",
      ar: "أول الأصابع على الوترين 3 و2: إصبع لكل نوتة، والوتر المطلق في الختام.",
    },
    bpm: 66,
    notes: phrase("D3 E3 F3 G3 F3 E3 D3:2 G3 A3 Bb3 C4 Bb3 A3 G3:2"),
    focus: [
      {
        en: "Fingertip right on the dot: on a fretless neck, the spot is the pitch.",
        ar: "رأس الإصبع على النقطة تمامًا: في زند بلا دساتين، المكان هو النغمة.",
      },
      {
        en: "Thumb relaxed behind the neck; fingers hover close to the strings.",
        ar: "الإبهام مرتاح خلف الزند، والأصابع قريبة من الأوتار.",
      },
      {
        en: "Sol and Do are open courses: let them ring while the hand resets.",
        ar: "صول ودو وتران مطلقان: دعهما يرنّان بينما تعود اليد إلى مكانها.",
      },
    ],
  }),
  scaleLesson(
    "ajam",
    76,
    { en: "Your first maqam: the major-scale shape, no quarter-tones.", ar: "مقامك الأول: شكل السلّم الكبير، بلا أرباع صوت." },
    [
      { en: "Start on course 4 with finger 2: that's Do.", ar: "ابدأ على الوتر 4 بالإصبع 2: هذه دو." },
      {
        en: "Ré, Sol and Do are open courses, so half the scale is free.",
        ar: "ري وصول ودو أوتار مطلقة، فنصف السلّم بلا يد يسرى.",
      },
      { en: "Hear the two half-steps: Mi→Fa and Si→Do.", ar: "استمع إلى نصفي الصوت: مي←فا وسي←دو." },
    ],
  ),
  scaleLesson(
    "nahawand",
    72,
    { en: "Same path as Ajam with three notes lowered.", ar: "المسار نفسه كعجم مع خفض ثلاث نوتات." },
    [
      { en: "Mi drops to Mi♭ and La to La♭.", ar: "مي تنخفض إلى مي♭، ولا إلى لا♭." },
      {
        en: "Up with Si natural (Hijaz on Sol), down with Si♭ (Kurd on Sol).",
        ar: "صعودًا بسي طبيعية (حجاز على صول)، ونزولًا بسي♭ (كرد على صول).",
      },
      { en: "La♭ → Si is a wide step: finger 1 to finger 3.", ar: "لا♭ ← سي بُعد واسع: من الإصبع 1 إلى الإصبع 3." },
    ],
  ),
  scaleLesson(
    "hijaz",
    72,
    { en: "The wide step that makes Hijaz sound like Hijaz.", ar: "البُعد الواسع الذي يجعل الحجاز حجازًا." },
    [
      {
        en: "Mi♭ → Fa♯ is a tone and a half: finger 1 to finger 3.",
        ar: "مي♭ ← فا♯ صوت ونصف: من الإصبع 1 إلى الإصبع 3.",
      },
      {
        en: "Let Fa♯ lean into Sol; that pull is the Hijaz colour.",
        ar: "دع فا♯ تميل نحو صول؛ هذا الانجذاب هو لون الحجاز.",
      },
      { en: "Upper part here: Nahawand on Sol (Si♭).", ar: "الجزء الأعلى هنا: نهاوند على صول (سي♭)." },
    ],
  ),
  scaleLesson(
    "bayati",
    66,
    { en: "Your first quarter-tone: Mi half-flat.", ar: "أول ربع صوت لك: مي نصف بيمول." },
    [
      {
        en: "Mi half-flat is finger 1, halfway between Mi♭ and Mi.",
        ar: "مي نصف بيمول بالإصبع 1، في منتصف المسافة بين مي♭ ومي.",
      },
      {
        en: "Sing the note first, then nudge the finger until it matches.",
        ar: "غنِّ النوتة أولًا، ثم حرّك الإصبع قليلًا حتى تتطابق.",
      },
      {
        en: "Try Mi♭, Mi half-flat, Mi in a row to hear the in-between.",
        ar: "جرّب مي♭ ثم مي نصف بيمول ثم مي، لتسمع ما بينها.",
      },
    ],
  ),
  scaleLesson(
    "rast",
    66,
    { en: "Two half-flats: Mi and Si. The father of the maqamat.", ar: "نصفا بيمول: مي وسي. أبو المقامات." },
    [
      {
        en: "Mi half-flat on course 3, Si half-flat on course 2.",
        ar: "مي نصف بيمول على الوتر 3، وسي نصف بيمول على الوتر 2.",
      },
      {
        en: "Up with Si half-flat, down with Si♭: the classic Rast turn.",
        ar: "صعودًا بسي نصف بيمول، ونزولًا بسي♭: الانعطافة الكلاسيكية للراست.",
      },
      { en: "Intonation first, speed later.", ar: "الدقة أولًا، والسرعة لاحقًا." },
    ],
  ),
  lesson({
    id: "bayati-phrase",
    group: "Phrases",
    title: { en: "Bayati phrase", ar: "جملة بياتي" },
    summary: {
      en: "A short line that circles Fa and Sol, then settles on Ré.",
      ar: "جملة قصيرة تدور حول فا وصول، ثم تستقر على ري.",
    },
    maqamId: "bayati",
    bpm: 76,
    notes: phrase(
      "G3 F3:.5 G3:.5 A3 G3 " +
        "F3:.5 E~3:.5 F3:.5 G3:.5 F3 E~3 " +
        "D3:.5 E~3:.5 F3:.5 G3:.5 F3:.5 E~3:.5 D3 " +
        "E~3 F3:.5 E~3:.5 D3:2",
    ),
    focus: [
      { en: "Circle Fa and Sol, then let the line sink home to Ré.", ar: "دُر حول فا وصول، ثم دع الجملة تهبط إلى ري." },
      { en: "Check the Mi half-flat every time it comes back.", ar: "تحقّق من مي نصف بيمول كلما عادت." },
      { en: "Comfortable? Switch the backing to Maqsum.", ar: "مرتاح؟ غيّر المرافقة إلى مقسوم." },
    ],
  }),
  lesson({
    id: "hijaz-phrase",
    group: "Phrases",
    title: { en: "Hijaz phrase", ar: "جملة حجاز" },
    summary: {
      en: "Lean into the wide step, resolve to Sol, come home to Ré.",
      ar: "اتكئ على البُعد الواسع، استقر على صول، ثم عُد إلى ري.",
    },
    maqamId: "hijaz",
    bpm: 76,
    notes: phrase(
      "D3 Eb3:.5 F#3:.5 G3:2 " +
        "A3:.5 G3:.5 F#3:.5 G3:.5 F#3 Eb3 " +
        "D3:.5 Eb3:.5 F#3:.5 G3:.5 F#3:.5 Eb3:.5 D3 " +
        "C3 Eb3 D3:2",
    ),
    focus: [
      { en: "Hold Sol in bar 1 and let the wide step settle.", ar: "أطِل صول في المازورة 1، ودع البُعد الواسع يستقر." },
      { en: "Low Do in the last bar: course 4, finger 2.", ar: "دو المنخفضة في المازورة الأخيرة: الوتر 4، الإصبع 2." },
      { en: "Then try it on Solo, with only the click.", ar: "ثم جرّبها في وضع «منفرد»، مع المترونوم وحده." },
    ],
  }),
];

export const lessonById = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id);

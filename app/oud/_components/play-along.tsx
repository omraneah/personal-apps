"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { getEngine } from "../_lib/audio";
import {
  BEATS_PER_BAR,
  LESSONS,
  lessonMarks,
  noteIndexAt,
  type Lesson,
  type LessonGroup,
  type LessonNote,
} from "../_lib/lessons";
import { nameIn } from "../_lib/i18n";
import { maqamById, toneOf, type Maqam, type Tone } from "../_lib/maqamat";
import { courseOf, fingerFor, pitchAt, pitchOf, type Position } from "../_lib/music";
import { iqaById } from "../_lib/rhythms";
import type { Cue } from "../_lib/transport";
import { Chip, Eyebrow, Panel, PlayButton, Segmented, Tempo } from "./controls";
import { NoteName } from "./glyphs";
import { useLocale, usePlayback, useSpaceToggle, useText } from "./hooks";
import { Neck } from "./neck";
import { OudFigure } from "./oud-figure";

type Mode = "listen" | "along" | "solo";
type Backing = "click" | "maqsum" | "off";

const PX_PER_BEAT = 110;
const GROUPS: LessonGroup[] = ["Foundations", "Scales", "Phrases"];
const MODE_LEVEL: Record<Mode, number> = { listen: 0.85, along: 0.32, solo: 0 };

const TEXT = {
  en: {
    groups: { Foundations: "Foundations", Scales: "Scales", Phrases: "Phrases" } satisfies Record<LessonGroup, string>,
    lessons: "Lessons",
    maqam: (name: string) => `Maqam ${name}`,
    play: (title: string) => `Play ${title}`,
    mode: "Mode",
    listen: "Listen",
    along: "Play along",
    solo: "Solo",
    backing: "Backing",
    click: "Click",
    maqsum: "Maqsum",
    off: "Off",
    loop: "Loop",
    focus: "Focus",
    neckHint: "Small numbers are fingers · pulsing ring = now · dashed ring = next · Space plays and stops",
    course: "Course",
    finger: "Finger",
    open: "Open",
    down: "↓ down",
    up: "↑ up",
    ready: "Get ready",
    now: "Now",
    startsOn: "Starts on",
    next: "Next",
    idle: "Press play, or click a note below",
    bar: (n: number) => `bar ${n}`,
    courseShort: (n: number) => `c${n}`,
  },
  ar: {
    groups: { Foundations: "الأساسيات", Scales: "السلالم", Phrases: "جمل لحنية" } satisfies Record<LessonGroup, string>,
    lessons: "الدروس",
    maqam: (name: string) => `مقام ${name}`,
    play: (title: string) => `اعزف ${title}`,
    mode: "الوضع",
    listen: "استمع",
    along: "اعزف معه",
    solo: "منفرد",
    backing: "المرافقة",
    click: "مترونوم",
    maqsum: "مقسوم",
    off: "بدون",
    loop: "تكرار",
    focus: "ركّز على",
    neckHint: "الأرقام الصغيرة = الأصابع · الحلقة النابضة = الآن · الحلقة المتقطعة = التالية · المسافة تشغّل وتوقف",
    course: "الوتر",
    finger: "الإصبع",
    open: "مطلق",
    down: "↓ نازلة",
    up: "↑ صاعدة",
    ready: "استعد",
    now: "الآن",
    startsOn: "يبدأ بـ",
    next: "التالية",
    idle: "اضغط تشغيل، أو اختر نوتة في الأسفل",
    bar: (n: number) => `مازورة ${n}`,
    courseShort: (n: number) => `و${n}`,
  },
};

export function PlayAlong({
  lesson,
  onSelect,
  flipped,
}: {
  lesson: Lesson;
  onSelect: (id: string) => void;
  flipped: boolean;
}) {
  // Lessons sit in a strip above the player, so the neck below gets the full width.
  return (
    <div className="space-y-5">
      <LessonList current={lesson.id} onSelect={onSelect} />
      <LessonPlayer key={lesson.id} lesson={lesson} flipped={flipped} />
    </div>
  );
}

function LessonList({ current, onSelect }: { current: string; onSelect: (id: string) => void }) {
  const t = useText(TEXT);
  const locale = useLocale();
  return (
    <nav aria-label={t.lessons} className="flex flex-wrap gap-x-6 gap-y-3">
      {GROUPS.map((group) => (
        <div key={group} className="flex flex-wrap items-center gap-1.5">
          <span className="me-1">
            <Eyebrow>{t.groups[group]}</Eyebrow>
          </span>
          {LESSONS.filter((l) => l.group === group).map((l) => {
            const number = LESSONS.indexOf(l) + 1;
            const selected = l.id === current;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onSelect(l.id)}
                aria-current={selected ? "true" : undefined}
                className={`flex items-center gap-2 whitespace-nowrap rounded-full border py-1 ps-1 pe-3 text-sm transition ${
                  selected ? "border-hot/60 bg-hot/10 text-ink" : "border-line text-dim hover:border-dim hover:text-ink"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                    selected ? "bg-hot text-night" : "bg-raised text-faint"
                  }`}
                >
                  {number}
                </span>
                {l.title[locale]}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

interface Live {
  mode: Mode;
  backing: Backing;
  loop: boolean;
}

/** Melody, click and drum cues. Each reads the live settings when it fires, so changes apply mid-run. */
function buildCues(lesson: Lesson, live: RefObject<Live>): Cue[] {
  const engine = getEngine();
  const melody: Cue[] = lesson.notes.map((n) => ({
    beat: n.beat,
    play: (when, secondsPerBeat, out) => {
      const level = MODE_LEVEL[live.current.mode];
      if (level === 0) return;
      engine.pluck(pitchOf(n.note), when, {
        ring: n.beats * secondsPerBeat + 0.04,
        level,
        doubled: courseOf(n.position.course).doubled,
        out: out.oud,
      });
    },
  }));
  const clicks: Cue[] = Array.from({ length: lesson.lengthBeats }, (_, beat) => ({
    beat,
    play: (when, _spb, out) => {
      if (live.current.backing === "click") engine.click(when, beat % BEATS_PER_BAR === 0, out.drum);
    },
  }));
  const maqsum = iqaById("maqsum");
  const drum: Cue[] = maqsum
    ? Array.from({ length: lesson.lengthBeats / BEATS_PER_BAR }, (_, bar) =>
        maqsum.pattern.flatMap((hit, step): Cue[] =>
          hit === "rest"
            ? []
            : [
                {
                  beat: bar * BEATS_PER_BAR + step / maqsum.stepsPerBeat,
                  play: (when, _spb, out) => {
                    if (live.current.backing !== "maqsum") return;
                    if (hit === "dum") engine.dum(when, 0.7, out.drum);
                    else engine.tak(when, 0.45, out.drum);
                  },
                },
              ],
        ),
      ).flat()
    : [];
  return [...melody, ...clicks, ...drum];
}

function LessonPlayer({ lesson, flipped }: { lesson: Lesson; flipped: boolean }) {
  const t = useText(TEXT);
  const locale = useLocale();
  const maqam = lesson.maqamId ? maqamById(lesson.maqamId) : undefined;
  const [mode, setMode] = useState<Mode>("listen");
  const [backing, setBacking] = useState<Backing>("click");
  const [loop, setLoop] = useState(false);
  const [bpm, setBpm] = useState(lesson.bpm);
  const [index, setIndex] = useState(-1);
  const [count, setCount] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const live = useRef<Live>({ mode, backing, loop });
  const { playing, start, stop, setBpm: retime } = usePlayback();

  useEffect(() => {
    live.current = { mode, backing, loop };
  }, [mode, backing, loop]);

  const cues = useMemo(() => buildCues(lesson, live), [lesson]);
  const marks = useMemo(() => lessonMarks(lesson, maqam), [lesson, maqam]);

  const moveTrack = (beat: number) => {
    if (trackRef.current) trackRef.current.style.transform = `translateX(${-beat * PX_PER_BEAT}px)`;
  };

  const reset = () => {
    setIndex(-1);
    setCount(null);
    moveTrack(0);
  };

  const toggle = () => {
    if (playing) {
      stop();
      reset();
      return;
    }
    const countIn = mode === "listen" ? 0 : BEATS_PER_BAR;
    start(
      { bpm, lengthBeats: lesson.lengthBeats, cues, countIn, loop: () => live.current.loop },
      {
        onFrame: (beat) => {
          const b = beat < 0 ? beat : beat % lesson.lengthBeats;
          moveTrack(b);
          setIndex(noteIndexAt(lesson.notes, b));
          setCount(beat < 0 ? Math.floor(beat) + countIn + 1 : null);
        },
        onEnd: reset,
      },
    );
  };

  useSpaceToggle(toggle);

  const changeTempo = (value: number) => {
    setBpm(value);
    retime(value);
  };

  /** Clicking a note in the lane plays it and jumps the view there. */
  const pickNote = (i: number) => {
    if (playing) return;
    const n = lesson.notes[i];
    const engine = getEngine();
    engine.pluck(pitchAt(n.position), engine.now(), { doubled: courseOf(n.position.course).doubled });
    setIndex(i);
    moveTrack(n.beat);
  };

  const now = index >= 0 ? lesson.notes[index] : null;
  const next = lesson.notes[index + 1] ?? null;
  const title = lesson.title[locale];
  const hear = (position: Position) => {
    const engine = getEngine();
    engine.pluck(pitchAt(position), engine.now(), { doubled: courseOf(position.course).doubled });
  };

  return (
    <div className="min-w-0 space-y-4">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
          {maqam && (
            <span className="rounded-full border border-upper/40 px-2.5 py-0.5 text-sm text-upper">
              {t.maqam(nameIn(maqam, locale))}
              {locale === "en" && <span className="font-arabic"> {maqam.arabic}</span>}
            </span>
          )}
        </div>
        <p className="mt-1 text-dim">{lesson.summary[locale]}</p>
      </div>

      <Panel className="flex flex-wrap items-center gap-x-6 gap-y-4 p-4">
        <PlayButton playing={playing} onClick={toggle} label={t.play(title)} />
        <Segmented
          label={t.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "listen", label: t.listen },
            { value: "along", label: t.along },
            { value: "solo", label: t.solo },
          ]}
        />
        <Tempo bpm={bpm} onChange={changeTempo} />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label={t.backing}
            value={backing}
            onChange={setBacking}
            options={[
              { value: "click", label: t.click },
              { value: "maqsum", label: t.maqsum },
              { value: "off", label: t.off },
            ]}
          />
          <Chip on={loop} onClick={() => setLoop(!loop)}>
            {t.loop}
          </Chip>
        </div>
      </Panel>

      {/* What to play now, and where it sits on the whole oud: the finger that presses it, the risha's stroke. */}
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <NowCard now={now} next={now ? next : lesson.notes[0]} count={count} playing={playing} />
        <Panel className="flex items-center p-2">
          <OudFigure
            marks={marks}
            active={now?.position ?? null}
            stroke={now?.stroke ?? null}
            flipped={flipped}
            onPick={hear}
          />
        </Panel>
      </div>

      <Lane lesson={lesson} maqam={maqam} index={index} trackRef={trackRef} onPick={pickNote} />

      <Panel className="p-3 sm:p-4">
        <Neck
          marks={marks}
          active={now?.position ?? null}
          upcoming={(now ? next : lesson.notes[0])?.position ?? null}
          flipped={flipped}
          fingerBadges
          onPick={hear}
        />
        <p className="mt-2 px-1 text-xs text-faint">{t.neckHint}</p>
      </Panel>

      <Panel className="p-5">
        <Eyebrow>{t.focus}</Eyebrow>
        <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm leading-relaxed text-dim md:grid-cols-3">
          {lesson.focus.map((point) => (
            <li key={point.en} className="flex gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-hot" />
              {point[locale]}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Where({ n, small = false }: { n: LessonNote; small?: boolean }) {
  const t = useText(TEXT);
  const finger = fingerFor(n.position.offset);
  return (
    <p className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 ${small ? "justify-end text-xs" : "text-sm"} text-dim`}>
      <span>
        {t.course} <span className="font-semibold text-ink">{n.position.course}</span>
      </span>
      <span>
        {finger === 0 ? (
          t.open
        ) : (
          <>
            {t.finger} <span className="font-semibold text-ink">{finger}</span>
          </>
        )}
      </span>
      <span className="font-semibold text-ink">{n.stroke === "down" ? t.down : t.up}</span>
    </p>
  );
}

function NowCard({
  now,
  next,
  count,
  playing,
}: {
  now: LessonNote | null;
  next: LessonNote | null;
  count: number | null;
  playing: boolean;
}) {
  const t = useText(TEXT);
  const heading = count !== null ? t.ready : now ? t.now : t.startsOn;
  const main = now ?? (count === null ? next : null);
  return (
    <Panel className="flex min-h-[150px] items-start justify-between gap-4 p-5">
      <div>
        <Eyebrow>{heading}</Eyebrow>
        {count !== null ? (
          <p className="mt-1 text-7xl font-bold tabular-nums leading-none text-hot">{count}</p>
        ) : (
          main && (
            <>
              <NoteName note={main.note} className="mt-1 text-7xl font-bold leading-none tracking-tight" />
              <Where n={main} />
            </>
          )
        )}
      </div>
      {(now || count !== null) && next && (
        <div className="text-end">
          <Eyebrow>{t.next}</Eyebrow>
          <NoteName note={next.note} className="mt-1 text-4xl font-semibold leading-none text-dim" />
          <Where n={next} small />
        </div>
      )}
      {!playing && !now && count === null && <p className="self-end text-end text-xs text-faint">{t.idle}</p>}
    </Panel>
  );
}

const TONE_BLOCK: Record<Tone, string> = {
  tonic: "bg-tonic text-night",
  lower: "bg-lower text-night",
  upper: "bg-upper text-night",
  pivot: "bg-linear-to-r from-lower from-50% to-upper to-50% text-night",
  plain: "bg-raised text-ink border border-line",
};

function Lane({
  lesson,
  maqam,
  index,
  trackRef,
  onPick,
}: {
  lesson: Lesson;
  maqam?: Maqam;
  index: number;
  trackRef: RefObject<HTMLDivElement | null>;
  onPick: (i: number) => void;
}) {
  const t = useText(TEXT);
  return (
    // Time runs left to right in both languages, like written music and the neck below.
    <div
      dir="ltr"
      className="relative h-[124px] overflow-hidden rounded-2xl border border-line bg-night/70 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
      <div ref={trackRef} className="absolute inset-y-0 left-[22%] will-change-transform">
        {Array.from({ length: lesson.lengthBeats + 1 }, (_, beat) => (
          <div
            key={beat}
            className={`absolute inset-y-0 w-px ${beat % BEATS_PER_BAR === 0 ? "bg-line" : "bg-line/40"}`}
            style={{ left: beat * PX_PER_BEAT }}
          >
            {beat % BEATS_PER_BAR === 0 && beat < lesson.lengthBeats && (
              <span className="absolute left-1.5 top-1 whitespace-nowrap text-[10px] text-faint">
                {t.bar(beat / BEATS_PER_BAR + 1)}
              </span>
            )}
          </div>
        ))}
        {lesson.notes.map((n, i) => {
          const tone = maqam ? toneOf(maqam, n.note).tone : "plain";
          const finger = fingerFor(n.position.offset);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPick(i)}
              tabIndex={-1}
              className={`absolute top-6 flex h-[84px] flex-col justify-between rounded-lg px-2 py-1.5 text-left transition-transform ${TONE_BLOCK[tone]} ${
                i === index ? "z-10 scale-[1.06] ring-2 ring-hot ring-offset-2 ring-offset-night" : ""
              }`}
              style={{ left: n.beat * PX_PER_BEAT + 3, width: n.beats * PX_PER_BEAT - 6 }}
            >
              <NoteName note={n.note} className="self-start text-base font-semibold" />
              <span className="flex items-center justify-between gap-1 text-[11px] font-medium opacity-80">
                <span>{n.stroke === "down" ? "↓" : "↑"}</span>
                <span className="flex items-center gap-1">
                  <span>{t.courseShort(n.position.course)}</span>
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-night/80 text-[9px] text-ink">
                    {finger}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-[22%] w-0.5 -translate-x-1/2 bg-hot shadow-[0_0_14px_var(--hot)]" />
    </div>
  );
}

"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getEngine } from "../_lib/audio";
import { nameIn, otherName } from "../_lib/i18n";
import { noteIndexAt, scaleRun } from "../_lib/lessons";
import {
  MAQAMAT,
  descendingOnly,
  jinsName,
  maqamMarks,
  toneOfDegree,
  type Maqam,
  type MaqamId,
  type Tone,
} from "../_lib/maqamat";
import { baseName, courseOf, firstPosition, inTones, pitchAt, pitchOf, spokenName, type Note, type Position } from "../_lib/music";
import { Chip, Eyebrow, Panel, PlayButton } from "./controls";
import { SvgNoteName, SvgText } from "./glyphs";
import { useLocale, useNameStyle, usePlayback, useText } from "./hooks";
import { Neck, TONE_FILL } from "./neck";
import { OudFigure } from "./oud-figure";

const SCALE_BPM = 100;

const TEXT = {
  en: {
    tabs: "Maqam",
    maqam: (name: string) => `Maqam ${name}`,
    showAll: "Show every note",
    playing: "Playing…",
    hear: "Hear the scale",
    play: (name: string) => `Play maqam ${name}`,
    tonic: "Tonic",
    lower: "Lower jins",
    ghammaz: "Ghammaz (pivot)",
    upper: "Upper jins",
    on: (jins: string, note: string) => `${jins} on ${note}`,
    down: "Only on the way down",
    faded: "Faded dots: same notes in other octaves",
    anatomy: "Anatomy · one octave, spaced by real distance",
    intervals: "Intervals in tones · click a note to hear it",
    anatomyLabel: (name: string) => `Anatomy of maqam ${name}`,
    tonicCaption: "TONIC",
    ghammazCaption: "GHAMMAZ",
    downCaption: "↓ DOWN",
    playNote: (name: string) => `Play ${name}`,
  },
  ar: {
    tabs: "المقام",
    maqam: (name: string) => `مقام ${name}`,
    showAll: "أظهر كل النوتات",
    playing: "يعزف…",
    hear: "اسمع السلّم",
    play: (name: string) => `اعزف مقام ${name}`,
    tonic: "القرار",
    lower: "الجنس الأسفل",
    ghammaz: "الغمّاز (المحور)",
    upper: "الجنس الأعلى",
    on: (jins: string, note: string) => `${jins} على ${note}`,
    down: "في النزول فقط",
    faded: "النقاط الباهتة: النوتات نفسها في أوكتافات أخرى",
    anatomy: "التشريح · أوكتاف واحد بمسافاته الحقيقية",
    intervals: "الأبعاد بالصوت الكامل · اضغط نوتة لتسمعها",
    anatomyLabel: (name: string) => `تشريح مقام ${name}`,
    tonicCaption: "القرار",
    ghammazCaption: "الغمّاز",
    downCaption: "↓ نزول",
    playNote: (name: string) => `اعزف ${name}`,
  },
};

export function Explorer({
  maqam,
  onSelect,
  flipped,
}: {
  maqam: Maqam;
  onSelect: (id: MaqamId) => void;
  flipped: boolean;
}) {
  const t = useText(TEXT);
  const locale = useLocale();
  const [showAll, setShowAll] = useState(false);
  const [flash, setFlash] = useState<Position | null>(null);
  const [runIndex, setRunIndex] = useState(-1);
  const { playing, start, stop } = usePlayback();
  const flashTimer = useRef<number | undefined>(undefined);
  const marks = useMemo(() => maqamMarks(maqam), [maqam]);
  const run = useMemo(() => scaleRun(maqam), [maqam]);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const hear = (position: Position) => {
    const engine = getEngine();
    engine.pluck(pitchAt(position), engine.now(), { doubled: courseOf(position.course).doubled });
    setFlash(position);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 700);
  };

  const hearNote = (n: Note) => {
    const position = firstPosition(pitchOf(n));
    if (position) hear(position);
  };

  const select = (id: MaqamId) => {
    stop();
    setRunIndex(-1);
    onSelect(id);
  };

  const toggleScale = () => {
    if (playing) {
      stop();
      setRunIndex(-1);
      return;
    }
    start(
      {
        bpm: SCALE_BPM,
        lengthBeats: 16,
        cues: run.map((n) => ({
          beat: n.beat,
          play: (when, secondsPerBeat, out) =>
            getEngine().pluck(pitchOf(n.note), when, {
              ring: n.beats * secondsPerBeat + 0.05,
              doubled: courseOf(n.position.course).doubled,
              out: out.oud,
            }),
        })),
      },
      { onFrame: (beat) => setRunIndex(noteIndexAt(run, beat)), onEnd: () => setRunIndex(-1) },
    );
  };

  const sounding = runIndex >= 0 ? run[runIndex] : null;
  const active = sounding ? sounding.position : flash;
  const activeNote = sounding ? sounding.note : null;
  const name = nameIn(maqam, locale);

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label={t.tabs} className="flex flex-wrap gap-2">
        {MAQAMAT.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={m.id === maqam.id}
            onClick={() => select(m.id)}
            className={`group flex items-baseline gap-2 rounded-xl border px-4 py-2 transition ${
              m.id === maqam.id ? "border-upper bg-upper/10 text-ink" : "border-line text-dim hover:border-dim hover:text-ink"
            }`}
          >
            <span className="font-medium">{nameIn(m, locale)}</span>
            {locale === "ar" ? (
              <span className="text-xs text-faint">{m.name}</span>
            ) : (
              <span className="font-arabic text-lg leading-none text-upper/80">{m.arabic}</span>
            )}
          </button>
        ))}
      </div>

      <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div>
          <h2 className="flex flex-wrap items-baseline gap-x-3 text-3xl font-semibold tracking-tight">
            {t.maqam(name)}
            {locale === "ar" ? (
              <span className="text-base font-normal text-faint">{otherName(maqam, locale)}</span>
            ) : (
              <span className="font-arabic text-3xl font-normal text-upper">{maqam.arabic}</span>
            )}
          </h2>
          <p className="mt-1 max-w-xl text-dim">{maqam.feel[locale]}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <PlayButton playing={playing} onClick={toggleScale} label={t.play(name)} />
            <span className="text-sm text-dim">{playing ? t.playing : t.hear}</span>
            <span className="mx-1 h-6 w-px bg-line" aria-hidden />
            <Chip on={showAll} onClick={() => setShowAll(!showAll)}>
              {t.showAll}
            </Chip>
          </div>
        </div>
        <Panel className="p-2">
          <OudFigure marks={marks} active={active} stroke={sounding?.stroke ?? null} flipped={flipped} onPick={hear} />
        </Panel>
      </div>

      <Panel className="p-3 sm:p-4">
        <Neck marks={marks} active={active} flipped={flipped} showAll={showAll} onPick={hear} />
        <Legend maqam={maqam} />
      </Panel>

      <Panel className="p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <Eyebrow>{t.anatomy}</Eyebrow>
          <p className="text-xs text-faint">{t.intervals}</p>
        </div>
        <Anatomy maqam={maqam} active={activeNote} onPlay={hearNote} />
      </Panel>
    </div>
  );
}

function Swatch({ tone, dashed = false }: { tone: Tone; dashed?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0.5" style={{ stopColor: "var(--lower)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--upper)" }} />
        </linearGradient>
      </defs>
      {dashed ? (
        <circle cx="8" cy="8" r="6.5" className="fill-none stroke-upper" strokeWidth={1.4} strokeDasharray="2.5 2" />
      ) : (
        <circle cx="8" cy="8" r="7" className={TONE_FILL[tone]} fill={tone === "pivot" ? `url(#${id})` : undefined} />
      )}
    </svg>
  );
}

function Legend({ maqam }: { maqam: Maqam }) {
  const t = useText(TEXT);
  const style = useNameStyle();
  const locale = useLocale();
  const on = (degree: number) => spokenName(maqam.ascending[degree], style, locale);
  const items: { tone: Tone; label: string; dashed?: boolean }[] = [
    { tone: "tonic", label: `${t.tonic} · ${on(0)}` },
    { tone: "lower", label: `${t.lower} · ${t.on(jinsName(maqam.lower.name, locale), on(maqam.lower.degree))}` },
    { tone: "pivot", label: `${t.ghammaz} · ${on(maqam.upper.degree)}` },
    { tone: "upper", label: `${t.upper} · ${t.on(jinsName(maqam.upper.name, locale), on(maqam.upper.degree))}` },
  ];
  if (maqam.descending) items.push({ tone: "upper", label: t.down, dashed: true });
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-1 text-sm text-dim">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <Swatch tone={item.tone} dashed={item.dashed} />
          {item.label}
        </li>
      ))}
      <li className="text-faint">{t.faded}</li>
    </ul>
  );
}

// Anatomy geometry, in viewBox units: one semitone of pitch = one UNIT of width.
const A_WIDTH = 1000;
const A_PAD = 64;
const UNIT = (A_WIDTH - A_PAD * 2) / 12;
const A_Y = 104;
const A_R = 19;
const DOWN_Y = 216;

function Anatomy({ maqam, active, onPlay }: { maqam: Maqam; active: Note | null; onPlay: (n: Note) => void }) {
  const t = useText(TEXT);
  const style = useNameStyle();
  const locale = useLocale();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const tonic = pitchOf(maqam.ascending[0]);
  const xOf = (n: Note) => A_PAD + (pitchOf(n) - tonic) * UNIT;
  const variants = descendingOnly(maqam);
  const height = variants.length > 0 ? DOWN_Y + 26 : A_Y + 74;
  const isActive = (n: Note) => active !== null && pitchOf(active) === pitchOf(n);
  const asc = maqam.ascending;

  const bracket = (from: number, to: number, y: number, label: string, className: string) => {
    const x1 = xOf(asc[from]);
    const x2 = xOf(asc[to]);
    return (
      <g className={className}>
        <path d={`M${x1} ${y + 9} V${y} H${x2} V${y + 9}`} fill="none" stroke="currentColor" strokeWidth={1.6} />
        <SvgText x={(x1 + x2) / 2} y={y - 8} fontSize={13} fontWeight={600} className="fill-current">
          {label}
        </SvgText>
      </g>
    );
  };

  const note = (n: Note, tone: Tone, x: number, y: number, r: number, dashed = false) => (
    <g
      key={`${pitchOf(n)}-${y}`}
      className="oud-dot"
      role="button"
      tabIndex={0}
      aria-label={t.playNote(spokenName(n, style, locale))}
      onClick={() => onPlay(n)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPlay(n);
        }
      }}
    >
      <circle className="oud-focus fill-none stroke-ink" cx={x} cy={y} r={r + 4} strokeWidth={1.5} />
      {dashed ? (
        <circle cx={x} cy={y} r={r} className="fill-night stroke-upper" strokeWidth={1.6} strokeDasharray="3 2.5" />
      ) : (
        <circle cx={x} cy={y} r={r} className={TONE_FILL[tone]} fill={tone === "pivot" ? `url(#${id})` : undefined} />
      )}
      <g className={dashed ? "text-upper" : tone === "plain" ? "text-ink" : "text-night"}>
        <SvgNoteName note={n} x={x} y={y + 4.5} size={13} />
      </g>
      {isActive(n) && <circle cx={x} cy={y} r={r + 6} className="oud-pulse fill-none stroke-hot" strokeWidth={3} />}
    </g>
  );

  const lowerLabel = t.on(jinsName(maqam.lower.name, locale), baseName(asc[maqam.lower.degree], style, locale));
  const upperLabel = t.on(jinsName(maqam.upper.name, locale), baseName(asc[maqam.upper.degree], style, locale));

  return (
    // Pitch runs low to high, left to right, in both languages, as on the neck.
    <div dir="ltr" className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${A_WIDTH} ${height}`}
        className="block w-full min-w-[640px] md:min-w-0"
        role="group"
        aria-label={t.anatomyLabel(nameIn(maqam, locale))}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0.5" style={{ stopColor: "var(--lower)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--upper)" }} />
          </linearGradient>
        </defs>
        {bracket(maqam.upper.degree, 7, 30, upperLabel, "text-upper")}
        {bracket(maqam.lower.degree, maqam.upper.degree, 62, lowerLabel, "text-lower")}
        <line x1={xOf(asc[0])} x2={xOf(asc[7])} y1={A_Y} y2={A_Y} className="stroke-line" strokeWidth={2} />

        {asc.slice(0, 7).map((n, i) => {
          const gap = pitchOf(asc[i + 1]) - pitchOf(n);
          const x = (xOf(n) + xOf(asc[i + 1])) / 2;
          const wide = gap >= 3;
          return (
            <text
              key={i}
              x={x}
              y={A_Y + 44}
              textAnchor="middle"
              fontSize={14}
              fontWeight={wide ? 700 : 500}
              className={wide ? "fill-hot" : "fill-dim"}
            >
              {inTones(gap)}
            </text>
          );
        })}

        {[0, maqam.upper.degree].map((degree) => (
          <SvgText key={degree} x={xOf(asc[degree])} y={A_Y + 64} fontSize={10} letterSpacing={1.2} className="fill-faint">
            {degree === 0 ? t.tonicCaption : t.ghammazCaption}
          </SvgText>
        ))}

        {asc.map((n, degree) => note(n, toneOfDegree(maqam, degree), xOf(n), A_Y, A_R))}

        {variants.length > 0 && (
          <>
            <SvgText x={A_PAD - 44} y={DOWN_Y + 4} side="left" fontSize={10} letterSpacing={1.2} className="fill-faint">
              {t.downCaption}
            </SvgText>
            {variants.map((v) => {
              const partner = asc.find((a) => a.letter === v.letter && a.octave === v.octave);
              return partner ? (
                <line
                  key={`link-${pitchOf(v)}`}
                  x1={xOf(partner)}
                  y1={A_Y + A_R + 4}
                  x2={xOf(v)}
                  y2={DOWN_Y - 17}
                  className="stroke-upper"
                  strokeOpacity={0.5}
                  strokeDasharray="3 3"
                />
              ) : null;
            })}
            {variants.map((v) => note(v, "upper", xOf(v), DOWN_Y, 15, true))}
          </>
        )}
      </svg>
    </div>
  );
}

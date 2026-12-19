"use client";

import { useId, type KeyboardEvent } from "react";
import type { Stroke } from "../_lib/lessons";
import type { NeckMark, Tone } from "../_lib/maqamat";
import { COURSES, fingerFor, spokenName, type CourseNumber, type Position } from "../_lib/music";
import { SvgText } from "./glyphs";
import { useLocale, useNameStyle, useText } from "./hooks";

/*
 * The whole oud, front view, as the player sees it: pegbox left, body right, bass course on top.
 * Proportions follow a typical Arabic oud. L is the scale length, nut to bridge; the neck is a third
 * of it, so the body starts exactly where the neck map ends (the fifth above each open course).
 */
const L = 540;
const NUT = 210;
const CY = 200;
const JOINT = NUT + L / 3;
const BRIDGE = NUT + L;
const TAIL = NUT + 1.135 * L;
const HALF = 0.29 * L;
const PEG_END = NUT - 125;
const FB_END = NUT + 0.4 * L;
const ROSE_X = NUT + 0.47 * L;
const ROSE_R = 0.066 * L;
const SMALL_X = NUT + 0.64 * L;
const SMALL_DY = 0.16 * L;
const SMALL_R = 0.026 * L;
const STRIKE_X = NUT + 0.8 * L;
const BRIDGE_HALF = 0.16 * L;

const LABELLED_BOX = "0 0 1000 396";
const COMPACT_BOX = `${PEG_END - 12} ${CY - HALF - 8} ${TAIL - PEG_END + 20} ${HALF * 2 + 16}`;

// Rounded so server and browser print identical attributes.
const r = (n: number) => Math.round(n * 100) / 100;

/** Where a note sits along the string: semitones above the open course → distance from the nut. */
const xOf = (offset: number) => r(NUT + (1 - 2 ** (-offset / 12)) * L);
/** The courses fan out from the nut to the bridge. */
const gapAt = (x: number) => 6 + (10 * (x - NUT)) / L;
const fingerboardHalf = (x: number) => 21 + (10 * (x - NUT)) / (FB_END - NUT);

const bx = (f: number) => r(JOINT + f * (TAIL - JOINT));
const BODY = [
  `M${r(JOINT)} ${CY - 30}`,
  `C${bx(0.16)} ${CY - 75} ${bx(0.36)} ${r(CY - HALF)} ${bx(0.62)} ${r(CY - HALF)}`,
  `C${bx(0.88)} ${r(CY - HALF)} ${r(TAIL)} ${r(CY - 0.62 * HALF)} ${r(TAIL)} ${CY}`,
  `C${r(TAIL)} ${r(CY + 0.62 * HALF)} ${bx(0.88)} ${r(CY + HALF)} ${bx(0.62)} ${r(CY + HALF)}`,
  `C${bx(0.36)} ${r(CY + HALF)} ${bx(0.16)} ${CY + 75} ${r(JOINT)} ${CY + 30}`,
  "Z",
].join(" ");
const FINGERBOARD = `M${NUT} ${CY - 21} L${r(FB_END - 10)} ${CY - 31} Q${r(FB_END + 8)} ${CY} ${r(FB_END - 10)} ${CY + 31} L${NUT} ${CY + 21} Z`;
const PEGBOX = `M${NUT} ${CY - 19} L${PEG_END} ${CY - 14} Q${PEG_END - 9} ${CY} ${PEG_END} ${CY + 14} L${NUT} ${CY + 19} Z`;
const SLOT = `M${NUT - 10} ${CY - 9} L${PEG_END + 12} ${CY - 6} L${PEG_END + 12} ${CY + 6} L${NUT - 10} ${CY + 9} Z`;
const GUARD = (() => {
  const x1 = r(NUT + 0.55 * L);
  const x2 = r(NUT + 0.71 * L);
  const x3 = r(NUT + 0.93 * L);
  return `M${x1} ${CY} C${x1 + 22} ${CY - 40} ${x2 - 30} ${CY - 46} ${x2} ${CY - 46} L${x3 - 8} ${CY - 50} Q${x3} ${CY - 50} ${x3} ${CY - 42} L${x3} ${CY + 42} Q${x3} ${CY + 50} ${x3 - 8} ${CY + 50} L${x2} ${CY + 46} C${x2 - 30} ${CY + 46} ${x1 + 22} ${CY + 40} ${x1} ${CY} Z`;
})();
const TOP_PEGS = Array.from({ length: 6 }, (_, i) => NUT - 20 - i * 19);
const BOTTOM_PEGS = Array.from({ length: 5 }, (_, i) => NUT - 29 - i * 19);

/** An eight-pointed star, the classic rosette lattice. */
function star(cx: number, cy: number, radius: number) {
  const square = (turn: number) =>
    Array.from({ length: 4 }, (_, i) => {
      const a = ((turn + i * 90) * Math.PI) / 180;
      return `${r(cx + radius * Math.cos(a))} ${r(cy + radius * Math.sin(a))}`;
    }).join(" L");
  return `M${square(0)} Z M${square(45)} Z`;
}

const DOT_FILL: Record<Tone, string> = {
  tonic: "fill-tonic",
  lower: "fill-lower",
  upper: "fill-upper",
  pivot: "fill-upper",
  plain: "fill-dim",
};

const TEXT = {
  en: {
    figure: "The whole oud, as you see it when you hold it.",
    pegs: ["Pegs", "tune here"],
    nut: ["Nut", ""],
    neck: ["Neck", "left hand"],
    zoom: "zoomed in below ↓",
    rosette: ["Rosette", ""],
    rightHand: ["Right hand", "the risha strikes here"],
    bridge: ["Bridge", "strings tied here"],
    soundboard: ["Soundboard", ""],
    course: (n: number, name: string) => `Course ${n}, open: ${name}. Activate to hear it.`,
    sep: " · ",
  },
  ar: {
    figure: "العود كاملًا، كما تراه حين تحمله.",
    pegs: ["الملاوي", "للدوزان"],
    nut: ["الأنف", ""],
    neck: ["الزند", "اليد اليسرى"],
    zoom: "مكبَّر في الأسفل ↓",
    rosette: ["الشمسية", ""],
    rightHand: ["اليد اليمنى", "الريشة تضرب هنا"],
    bridge: ["الفرس", "تُربط فيه الأوتار"],
    soundboard: ["الوجه", ""],
    course: (n: number, name: string) => `الوتر ${n}، مطلق: ${name}. اضغط لتسمعه.`,
    sep: " · ",
  },
};

export interface OudFigureProps {
  /** Notes to dot along the strings, coloured by their role. */
  marks?: readonly NeckMark[];
  /** The note sounding now: its finger presses it, its string glows from finger to bridge. */
  active?: Position | null;
  /** The risha stroke for the note sounding now. */
  stroke?: Stroke | null;
  /** Course 1 on top instead of the bass. */
  flipped?: boolean;
  /** Name the parts and the courses (the large figure); off for the small one beside the controls. */
  labelled?: boolean;
  /** Activating a string plays it open. */
  onPick?: (position: Position) => void;
}

export function OudFigure({ marks = [], active, stroke, flipped = false, labelled = false, onPick }: OudFigureProps) {
  const style = useNameStyle();
  const locale = useLocale();
  const t = useText(TEXT);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  // +1: the treble side (course 1, where the left fingers come from) is at the bottom.
  const s = flipped ? -1 : 1;
  const slot = (course: CourseNumber) => (flipped ? course - 1 : 6 - course) - 2.5;
  const yOf = (course: CourseNumber, x: number) => r(CY + slot(course) * gapAt(x));

  const finger = active ? fingerFor(active.offset) : 0;
  const activeX = active ? xOf(active.offset) : 0;
  const tipY = active ? yOf(active.course, STRIKE_X) : CY;

  const play = (course: CourseNumber) => onPick?.({ course, offset: 0 });
  const onKey = (course: CourseNumber) => (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      play(course);
    }
  };

  // The risha: a slender leaf from its tip on the string up into the right hand, on the bass side.
  const rishaEnd = { x: STRIKE_X + 30, y: CY - s * 74 };
  const dx = rishaEnd.x - STRIKE_X;
  const dy = rishaEnd.y - tipY;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * 5;
  const ny = (dx / length) * 5;
  const mid = { x: STRIKE_X + dx * 0.55, y: tipY + dy * 0.55 };
  const risha = `M${STRIKE_X} ${tipY} Q${r(mid.x + nx)} ${r(mid.y + ny)} ${rishaEnd.x} ${rishaEnd.y} Q${r(mid.x - nx)} ${r(mid.y - ny)} ${STRIKE_X} ${tipY} Z`;

  const label = (
    [name, rest]: string[],
    x: number,
    y: number,
    leader?: [number, number, number, number],
    side: "left" | "centre" = "centre",
  ) => (
    <g key={name}>
      {leader && (
        <line
          x1={r(leader[0])}
          y1={r(leader[1])}
          x2={r(leader[2])}
          y2={r(leader[3])}
          className="stroke-dim"
          strokeOpacity={0.45}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <SvgText x={r(x)} y={r(y)} side={side} fontSize={12.5}>
        <tspan className="fill-ink" fontWeight={600}>
          {name}
        </tspan>
        {rest && <tspan className="fill-dim">{t.sep + rest}</tspan>}
      </SvgText>
    </g>
  );

  return (
    <svg
      direction="ltr"
      viewBox={labelled ? LABELLED_BOX : COMPACT_BOX}
      className="block h-auto w-full select-none"
      role="group"
      aria-label={t.figure}
    >
      <defs>
        <radialGradient id={`${id}-board`} cx="0.62" cy="0.5" r="0.62">
          <stop offset="0" style={{ stopColor: "var(--soundboard-light)" }} />
          <stop offset="1" style={{ stopColor: "var(--soundboard-dark)" }} />
        </radialGradient>
      </defs>

      {/* Pegbox and pegs. */}
      <path d={PEGBOX} fill="var(--pegbox)" />
      <path d={SLOT} fill="var(--night)" opacity={0.8} />
      {[...TOP_PEGS.map((x) => ({ x, side: -1 })), ...BOTTOM_PEGS.map((x) => ({ x, side: 1 }))].map(({ x, side }) => (
        <g key={`${x}-${side}`} fill="var(--peg)" stroke="var(--peg)">
          <line x1={x} x2={x} y1={CY + side * 14} y2={CY + side * 30} strokeWidth={3.5} />
          <ellipse cx={x} cy={CY + side * 36} rx={4.6} ry={7} stroke="none" />
        </g>
      ))}

      {/* Body (the soundboard), its rosettes, the pickguard and the bridge. */}
      <path d={BODY} fill={`url(#${id}-board)`} stroke="var(--binding)" strokeWidth={3} />
      <path d={GUARD} fill="var(--guard)" opacity={0.85} />
      {[
        { x: ROSE_X, y: CY, radius: ROSE_R },
        { x: SMALL_X, y: CY - SMALL_DY, radius: SMALL_R },
        { x: SMALL_X, y: CY + SMALL_DY, radius: SMALL_R },
      ].map(({ x, y, radius }) => (
        <g key={`${x}-${y}`}>
          <circle cx={r(x)} cy={r(y)} r={r(radius)} fill="var(--rosette)" />
          <circle cx={r(x)} cy={r(y)} r={r(radius + 2.5)} fill="none" className="stroke-string" strokeOpacity={0.35} />
          <path d={star(x, y, radius * 0.78)} fill="none" className="stroke-string" strokeOpacity={0.3} />
          <circle cx={r(x)} cy={r(y)} r={r(radius * 0.32)} fill="none" className="stroke-string" strokeOpacity={0.3} />
        </g>
      ))}
      <rect
        x={BRIDGE - 5}
        y={r(CY - BRIDGE_HALF)}
        width={10}
        height={r(BRIDGE_HALF * 2)}
        rx={4}
        fill="var(--fingerboard)"
        stroke="var(--peg)"
        strokeOpacity={0.6}
      />

      {/* Neck: the fingerboard runs from the nut onto the soundboard. */}
      <path d={FINGERBOARD} fill="var(--fingerboard)" />
      <rect x={NUT - 2} y={CY - 20} width={4} height={40} rx={1} className="fill-tonic" opacity={0.85} />
      {labelled && (
        <rect
          x={NUT - 6}
          y={CY - 36}
          width={r(JOINT - NUT + 10)}
          height={72}
          rx={10}
          fill="none"
          className="stroke-hot"
          strokeOpacity={0.6}
          strokeDasharray="5 4"
          vectorEffect="non-scaling-stroke"
        />
      )}

      {/* Strings: into the pegbox (faint), then nut to bridge. Courses 1–5 are pairs. */}
      {COURSES.map((course) => {
        const y1 = yOf(course.number, NUT);
        const y2 = yOf(course.number, BRIDGE);
        const pair = course.doubled ? [-1.1, 1.1] : [0];
        return (
          <g key={course.number}>
            {pair.map((d) => {
              // Strings counted from the top alternate between the top and bottom rows of pegs.
              const index = (slot(course.number) + 2.5) * 2 + (d > 0 ? 1 : 0);
              const top = index % 2 === 0;
              const pegs = top ? TOP_PEGS : BOTTOM_PEGS;
              const pegX = pegs[Math.floor(index / 2) % pegs.length];
              return (
                <g key={d} className="stroke-string">
                  <line
                    x1={NUT}
                    y1={r(y1 + d)}
                    x2={pegX}
                    y2={CY + (top ? -8 : 8)}
                    strokeOpacity={0.3}
                    strokeWidth={0.8}
                    vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={NUT}
                    y1={r(y1 + d)}
                    x2={BRIDGE}
                    y2={r(y2 + d * 1.3)}
                    strokeOpacity={0.75}
                    strokeWidth={course.doubled ? 0.8 : 1.4}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Where the notes sit on the real neck. */}
      {marks.map((mark) => {
        const x = xOf(mark.position.offset);
        return (
          <circle
            key={`${mark.position.course}:${mark.position.offset}`}
            cx={x}
            cy={yOf(mark.position.course, x)}
            r={labelled ? 3.4 : 5}
            className={DOT_FILL[mark.tone]}
            opacity={mark.soft ? 0.45 : 0.95}
            pointerEvents="none"
          />
        );
      })}

      {/* The sounding note: the string vibrates from the finger to the bridge. */}
      {active && (
        <g pointerEvents="none">
          <line
            x1={activeX}
            y1={yOf(active.course, activeX)}
            x2={BRIDGE}
            y2={yOf(active.course, BRIDGE)}
            className="stroke-hot"
            strokeWidth={2.2}
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={activeX} cy={yOf(active.course, activeX)} r={11} className="fill-hot" opacity={0.25} />
          <circle cx={activeX} cy={yOf(active.course, activeX)} r={4.5} className="fill-hot" />
        </g>
      )}

      {/* Left hand: thumb behind the neck, palm under it, fingers 1–4 over the treble edge. */}
      <g pointerEvents="none">
        <g opacity={0.22} fill="var(--skin)" stroke="var(--skin)">
          <ellipse cx={xOf(3.5)} cy={CY + s * 86} rx={68} ry={25} stroke="none" />
          {[1, 2, 3, 4].map((f) => {
            if (f === finger) return null;
            const x = xOf(f + 1);
            return (
              <line
                key={f}
                x1={x}
                y1={CY + s * 70}
                x2={x}
                y2={r(CY + s * (fingerboardHalf(x) + 1))}
                strokeWidth={12}
                strokeLinecap="round"
              />
            );
          })}
        </g>
        <ellipse
          cx={xOf(2.5)}
          cy={CY - s * 3}
          rx={15}
          ry={7.5}
          fill="none"
          stroke="var(--skin)"
          strokeOpacity={0.45}
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
        {finger > 0 && active && (
          <line
            x1={xOf(finger + 1)}
            y1={CY + s * 70}
            x2={activeX}
            y2={yOf(active.course, activeX)}
            className="stroke-hot"
            strokeOpacity={0.75}
            strokeWidth={12}
            strokeLinecap="round"
          />
        )}
        {[1, 2, 3, 4].map((f) => (
          <text
            key={f}
            x={xOf(f + 1)}
            y={CY + s * 92 + 4}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            className={f === finger ? "fill-hot" : "fill-ink"}
            opacity={f === finger ? 1 : 0.7}
          >
            {f}
          </text>
        ))}
      </g>

      {/* Right hand: a fist over the bass side, the risha down to the string, its stroke direction. */}
      <g pointerEvents="none">
        <ellipse
          cx={STRIKE_X + 36}
          cy={CY - s * 88}
          rx={26}
          ry={18}
          transform={`rotate(${-20 * s} ${STRIKE_X + 36} ${CY - s * 88})`}
          fill="var(--skin)"
          opacity={0.22}
        />
        <path d={risha} className="fill-tonic" opacity={0.92} />
        {(["down", "up"] as const).map((direction, i) => {
          const x = STRIKE_X - 20 - i * 12;
          const toward = direction === "down" ? s : -s;
          const on = stroke === direction;
          return (
            <g key={direction} className={on ? "stroke-hot" : "stroke-dim"} strokeOpacity={on ? 1 : 0.5}>
              <line x1={x} x2={x} y1={tipY - toward * 13} y2={tipY + toward * 13} strokeWidth={on ? 2.2 : 1.4} />
              <path
                d={`M${x - 4} ${r(tipY + toward * 8)} L${x} ${r(tipY + toward * 13)} L${x + 4} ${r(tipY + toward * 8)}`}
                fill="none"
                strokeWidth={on ? 2.2 : 1.4}
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>

      {/* Each course is a button: activate it to hear it open. */}
      {COURSES.map((course) => {
        const name = spokenName(course.open, style, locale);
        return (
          <line
            key={course.number}
            role="button"
            tabIndex={0}
            aria-label={t.course(course.number, name)}
            onClick={() => play(course.number)}
            onKeyDown={onKey(course.number)}
            x1={NUT}
            y1={yOf(course.number, NUT)}
            x2={BRIDGE}
            y2={yOf(course.number, BRIDGE)}
            stroke="transparent"
            strokeWidth={6}
            className="cursor-pointer outline-none focus-visible:stroke-ink/40"
          >
            <title>{t.course(course.number, name)}</title>
          </line>
        );
      })}

      {labelled && (
        <g>
          {label(t.pegs, PEG_END + 62, CY + s * 74 + 4, [PEG_END + 62, CY + s * 48, PEG_END + 62, CY + s * 60])}
          {label(t.nut, NUT, CY - s * 62 + 4, [NUT, CY - s * 52, NUT, CY - s * 22])}
          {label(t.neck, NUT + 110, CY - s * (s > 0 ? 70 : 52) + 4)}
          <SvgText x={NUT + 110} y={CY - s * (s > 0 ? 54 : 68) + 4} fontSize={10.5} className="fill-hot">
            {t.zoom}
          </SvgText>
          {label(t.rosette, ROSE_X, CY - s * 128 + 4, [ROSE_X, CY - s * 118, ROSE_X, CY - s * (ROSE_R + 3)])}
          {label(t.rightHand, STRIKE_X + 36, CY - s * (HALF + 22) + 4, [
            STRIKE_X + 36,
            CY - s * (HALF + 12),
            STRIKE_X + 36,
            CY - s * 108,
          ])}
          {label(
            t.bridge,
            TAIL + 16,
            CY + s * 112 + 4,
            [BRIDGE + 4, CY + s * BRIDGE_HALF, TAIL + 12, CY + s * 108],
            "left",
          )}
          {label(t.soundboard, ROSE_X + 70, CY + s * (HALF + 26) + 4, [
            ROSE_X + 70,
            CY + s * 112,
            ROSE_X + 70,
            CY + s * (HALF + 12),
          ])}
          {/* Course numbers and open notes, where the strings are tied. */}
          {COURSES.map((course) => (
            <SvgText
              key={course.number}
              x={BRIDGE + 11}
              y={r(yOf(course.number, BRIDGE) + 3.5)}
              side="left"
              fontSize={9.5}
              className="fill-ink"
              opacity={0.8}
            >
              {`${course.number} · ${spokenName(course.open, style, locale)}`}
            </SvgText>
          ))}
        </g>
      )}
    </svg>
  );
}

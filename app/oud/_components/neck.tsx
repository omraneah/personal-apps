"use client";

import { useId, type KeyboardEvent } from "react";
import type { NeckMark, Tone } from "../_lib/maqamat";
import {
  COURSES,
  NECK_SPAN,
  fingerFor,
  neckFraction,
  pitchAt,
  positionKey,
  samePosition,
  spell,
  spokenName,
  type CourseNumber,
  type Position,
} from "../_lib/music";
import { SvgNoteName, SvgText } from "./glyphs";
import { useLocale, useNameStyle, useText } from "./hooks";

const TEXT = {
  en: {
    label: "Oud neck. Each dot is a note; activate one to hear it.",
    open: "OPEN",
    fingers: "FINGERS · FIRST POSITION",
    course: (n: number) => `course ${n}`,
    finger: (n: number) => `finger ${n}`,
    openCourse: "open",
    sep: ", ",
  },
  ar: {
    label: "زند العود. كل نقطة نوتة؛ اضغطها لتسمعها.",
    open: "مطلق",
    fingers: "الأصابع · الوضعية الأولى",
    course: (n: number) => `الوتر ${n}`,
    finger: (n: number) => `الإصبع ${n}`,
    openCourse: "مطلق",
    sep: "، ",
  },
};

// Geometry, in viewBox units. Positions follow string physics: notes crowd together toward the body.
const WIDTH = 1000;
const OPEN_X = 64;
const NUT_X = 104;
const END_X = 970;
const HEADER = 34;
const ROW = 38;
const NECK_TOP = HEADER + 6;
const FIRST_ROW = NECK_TOP + 24;
const NECK_BOTTOM = FIRST_ROW + ROW * 5 + 24;
const HEIGHT = NECK_BOTTOM + 8;
const DOT = 15;

// Rounded so server and browser print identical attributes (their pow() can differ in the last bit).
const xAt = (offset: number) =>
  offset === 0 ? OPEN_X : Math.round((NUT_X + neckFraction(offset) * (END_X - NUT_X)) * 100) / 100;

export const TONE_FILL: Record<Tone, string> = {
  tonic: "fill-tonic",
  lower: "fill-lower",
  upper: "fill-upper",
  pivot: "",
  plain: "fill-raised stroke-line",
};
const TONE_STROKE: Record<Tone, string> = {
  tonic: "stroke-tonic",
  lower: "stroke-lower",
  upper: "stroke-upper",
  pivot: "stroke-upper",
  plain: "stroke-dim",
};
const TONE_TEXT: Record<Tone, string> = {
  tonic: "text-tonic",
  lower: "text-lower",
  upper: "text-upper",
  pivot: "text-upper",
  plain: "text-ink",
};

export interface NeckProps {
  marks: NeckMark[];
  /** Ringed and pulsing: the note sounding now. */
  active?: Position | null;
  /** Dashed ring: the note coming next. */
  upcoming?: Position | null;
  /** Course 1 on top instead of the bass. */
  flipped?: boolean;
  /** Name every semitone position, not just the marks. */
  showAll?: boolean;
  /** Small finger numbers on each mark. */
  fingerBadges?: boolean;
  onPick?: (position: Position) => void;
}

export function Neck({ marks, active, upcoming, flipped = false, showAll = false, fingerBadges = false, onPick }: NeckProps) {
  const style = useNameStyle();
  const locale = useLocale();
  const t = useText(TEXT);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rowY = (course: CourseNumber) => FIRST_ROW + (flipped ? course - 1 : 6 - course) * ROW;
  const taken = new Set(marks.map((m) => positionKey(m.position)));
  const ordered = [...marks].sort((a, b) => Number(Boolean(b.soft)) - Number(Boolean(a.soft)));

  const pick = (position: Position) => onPick?.(position);
  const onKey = (position: Position) => (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(position);
    }
  };

  return (
    // The neck is a picture of the instrument: it keeps its direction in Arabic. Phones scroll it; wider screens fit it.
    <div dir="ltr" className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full min-w-[720px] select-none md:min-w-0"
        role="group"
        aria-label={t.label}
      >
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--wood-top)" }} />
            <stop offset="1" style={{ stopColor: "var(--wood-bottom)" }} />
          </linearGradient>
          <linearGradient id={`${id}-fade`} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: "var(--panel)", stopOpacity: 0 }} />
            <stop offset="1" style={{ stopColor: "var(--panel)", stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id={`${id}-pivot`} x1="0" x2="1">
            <stop offset="0.5" style={{ stopColor: "var(--lower)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--upper)" }} />
          </linearGradient>
        </defs>

        {/* Header: open strings, then where each finger lands in first position. */}
        <SvgText x={OPEN_X} y={20} fontSize={9.5} letterSpacing={1.2} className="fill-faint">
          {t.open}
        </SvgText>
        <text x={22} y={20} textAnchor="middle" fontSize={9.5} letterSpacing={1.2} className="fill-faint">
          #
        </text>
        {[1, 2, 3, 4].map((finger) => {
          const x = xAt(finger + 1);
          return (
            <g key={finger}>
              <circle cx={x} cy={16} r={9} className="fill-none stroke-line" />
              <text x={x} y={19.5} textAnchor="middle" fontSize={10} fontWeight={600} className="fill-dim">
                {finger}
              </text>
              <line
                x1={x}
                x2={x}
                y1={NECK_TOP}
                y2={NECK_BOTTOM}
                className="stroke-ink"
                strokeOpacity={0.06}
                strokeDasharray="2 5"
              />
            </g>
          );
        })}
        <SvgText x={xAt(5) + 20} y={20} side="left" fontSize={9.5} letterSpacing={1.2} className="fill-faint">
          {t.fingers}
        </SvgText>

        {/* Fingerboard, fading into the body; the nut. */}
        <rect x={NUT_X} y={NECK_TOP} width={WIDTH - NUT_X} height={NECK_BOTTOM - NECK_TOP} rx={8} fill={`url(#${id}-wood)`} />
        <rect x={WIDTH - 110} y={NECK_TOP} width={110} height={NECK_BOTTOM - NECK_TOP} fill={`url(#${id}-fade)`} />
        <rect
          x={NUT_X - 7}
          y={NECK_TOP - 2}
          width={7}
          height={NECK_BOTTOM - NECK_TOP + 4}
          rx={2}
          className="fill-tonic"
          opacity={0.85}
        />

        {/* Strings: pairs for courses 1–5, a single wound bass for course 6. */}
        {COURSES.map((course) => {
          const y = rowY(course.number);
          return (
            <g key={course.number} className="stroke-string">
              {course.doubled ? (
                <>
                  <line x1={NUT_X - 4} x2={WIDTH} y1={y - 2.2} y2={y - 2.2} strokeWidth={1} strokeOpacity={0.75} />
                  <line x1={NUT_X - 4} x2={WIDTH} y1={y + 2.2} y2={y + 2.2} strokeWidth={1} strokeOpacity={0.75} />
                </>
              ) : (
                <line x1={NUT_X - 4} x2={WIDTH} y1={y} y2={y} strokeWidth={2.4} strokeOpacity={0.85} />
              )}
              <text x={22} y={y + 4} textAnchor="middle" fontSize={11} stroke="none" className="fill-faint">
                {course.number}
              </text>
            </g>
          );
        })}

        {/* Every other position: a quiet dot (or its name), still playable. */}
        {COURSES.flatMap((course) =>
          Array.from({ length: NECK_SPAN + 1 }, (_, offset) => {
            const position: Position = { course: course.number, offset };
            if (taken.has(positionKey(position))) return null;
            const x = xAt(offset);
            const y = rowY(course.number);
            const n = spell(pitchAt(position));
            const named = showAll || offset === 0;
            return (
              <g key={positionKey(position)} className="cursor-pointer" onClick={() => pick(position)}>
                <title>{`${spokenName(n, style, locale)}${t.sep}${t.course(course.number)}`}</title>
                <circle
                  cx={x}
                  cy={y}
                  r={DOT - 2}
                  fill={offset === 0 ? "var(--night)" : "transparent"}
                  className={offset === 0 ? "stroke-line" : ""}
                />
                {named ? (
                  <g className="text-faint">
                    <SvgNoteName note={n} x={x} y={y + 3.5} size={10} />
                  </g>
                ) : (
                  <circle cx={x} cy={y} r={2.6} className="fill-faint" pointerEvents="none" />
                )}
              </g>
            );
          }),
        )}

        {/* The marks: soft ones (outside the core octave) first, so the core draws on top. */}
        {ordered.map((mark) => {
          const { position, note, tone } = mark;
          const x = xAt(position.offset);
          const y = rowY(position.course);
          const finger = fingerFor(position.offset);
          const label = [
            spokenName(note, style, locale),
            t.course(position.course),
            finger === 0 ? t.openCourse : t.finger(finger),
          ].join(t.sep);
          return (
            <g
              key={positionKey(position)}
              className="oud-dot"
              role="button"
              tabIndex={0}
              aria-label={label}
              onClick={() => pick(position)}
              onKeyDown={onKey(position)}
              opacity={mark.soft ? 0.5 : 1}
            >
              <title>{label}</title>
              <circle className="oud-focus fill-none stroke-ink" cx={x} cy={y} r={DOT + 4} strokeWidth={1.5} />
              {mark.variant ? (
                <circle
                  cx={x}
                  cy={y}
                  r={DOT - 1}
                  className={`fill-night ${TONE_STROKE[tone]}`}
                  strokeWidth={1.6}
                  strokeDasharray="3 2.5"
                />
              ) : (
                <circle
                  cx={x}
                  cy={y}
                  r={DOT}
                  className={TONE_FILL[tone]}
                  fill={tone === "pivot" ? `url(#${id}-pivot)` : undefined}
                />
              )}
              <g className={mark.variant ? TONE_TEXT[tone] : tone === "plain" ? "text-ink" : "text-night"}>
                <SvgNoteName note={note} x={x} y={y + 3.8} size={11} />
              </g>
              {fingerBadges && finger > 0 && (
                <g pointerEvents="none">
                  <circle cx={x + 12} cy={y + 12} r={7} className="fill-night stroke-line" />
                  <text x={x + 12} y={y + 15.2} textAnchor="middle" fontSize={9} fontWeight={700} className="fill-ink">
                    {finger}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {upcoming && !samePosition(upcoming, active) && (
          <circle
            cx={xAt(upcoming.offset)}
            cy={rowY(upcoming.course)}
            r={DOT + 5}
            className="fill-none stroke-ink"
            strokeOpacity={0.5}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        )}
        {active && (
          <g pointerEvents="none">
            <circle cx={xAt(active.offset)} cy={rowY(active.course)} r={DOT + 9} className="fill-hot" opacity={0.16} />
            <circle
              cx={xAt(active.offset)}
              cy={rowY(active.course)}
              r={DOT + 5}
              className="oud-pulse fill-none stroke-hot"
              strokeWidth={3}
            />
          </g>
        )}
      </svg>
    </div>
  );
}

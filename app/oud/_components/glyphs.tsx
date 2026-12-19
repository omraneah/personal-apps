"use client";

import type { SVGProps } from "react";
import { baseName, namesRunRtl, spokenName, type Accidental, type Note } from "../_lib/music";
import { useLocale, useNameStyle } from "./hooks";

// Accidentals are drawn, not typed: the half-flat (a flat with a stroke through its stem)
// has no glyph every font carries. Paths sit on a 10-unit em with the origin on the baseline.
const FLAT = "M0.8 -8.8 V1 C3.4 -0.6 4.9 -2.1 4.6 -3.7 C4.3 -5.3 2.3 -5.4 0.8 -3.4";
const SLASH = "M-1.2 -5.2 L2.9 -7.3";
const SHARP_STEMS = "M1.5 -9 V1.4 M3.7 -9.8 V0.6";
const SHARP_BARS = "M0 -5.3 L5.2 -6.7 M0 -1.9 L5.2 -3.3";

const LINE = { fill: "none", stroke: "currentColor", strokeLinecap: "round" } as const;

export function AccidentalShape({ accidental }: { accidental: Accidental }) {
  if (accidental === "flat") return <path d={FLAT} {...LINE} strokeWidth={1.15} />;
  if (accidental === "halfFlat")
    return (
      <>
        <path d={FLAT} {...LINE} strokeWidth={1.15} />
        <path d={SLASH} {...LINE} strokeWidth={1.2} />
      </>
    );
  if (accidental === "sharp")
    return (
      <>
        <path d={SHARP_STEMS} {...LINE} strokeWidth={0.9} />
        <path d={SHARP_BARS} {...LINE} strokeWidth={1.7} />
      </>
    );
  return null;
}

/** A note name in HTML: "Mi" plus a drawn accidental, read aloud as "Mi half-flat". Arabic solfège runs right to left. */
export function NoteName({ note, className = "" }: { note: Note; className?: string }) {
  const style = useNameStyle();
  const locale = useLocale();
  return (
    <span dir={namesRunRtl(style, locale) ? "rtl" : "ltr"} className={`inline-flex items-baseline ${className}`}>
      <span className="sr-only">{spokenName(note, style, locale)}</span>
      <span aria-hidden>{baseName(note, style, locale)}</span>
      {note.accidental !== "natural" && (
        <svg aria-hidden viewBox="-1.5 -10.5 7.5 12.5" className="ms-[0.05em] h-[0.8em] w-[0.48em] overflow-visible">
          <AccidentalShape accidental={note.accidental} />
        </svg>
      )}
    </span>
  );
}

// Advance widths (in em, semibold Geist / IBM Plex Sans Arabic, measured in Chrome) so SVG labels
// can be centred without measuring text at render time.
const NAME_WIDTH: Record<string, number> = {
  Do: 1.25,
  Ré: 1.21,
  Mi: 1.09,
  Fa: 1.1,
  Sol: 1.47,
  La: 1.08,
  Si: 0.89,
  دو: 0.97,
  ري: 1.08,
  مي: 1.22,
  فا: 0.76,
  صول: 2.03,
  لا: 0.52,
  سي: 1.36,
};

/** A note name centred on (x, y-baseline) inside an SVG. Colour comes from the parent's `color`. */
export function SvgNoteName({ note, x, y, size }: { note: Note; x: number; y: number; size: number }) {
  const style = useNameStyle();
  const locale = useLocale();
  const name = baseName(note, style, locale);
  const rtl = namesRunRtl(style, locale);
  const textWidth = (NAME_WIDTH[name] ?? 0.66 * name.length) * size;
  const glyphWidth = note.accidental === "natural" ? 0 : size * 0.52;
  const left = x - (textWidth + glyphWidth) / 2;
  // Arabic reads name-then-accidental from the right, so the accidental sits on the left.
  const textCentre = rtl ? left + glyphWidth + textWidth / 2 : left + textWidth / 2;
  const glyphX = rtl ? left + size * 0.12 : left + textWidth + size * 0.05;
  return (
    <g aria-hidden pointerEvents="none">
      <text x={textCentre} y={y} textAnchor="middle" fontSize={size} fontWeight={600} className="fill-current">
        {name}
      </text>
      {glyphWidth > 0 && (
        <g transform={`translate(${glyphX} ${y}) scale(${size / 10})`}>
          <AccidentalShape accidental={note.accidental} />
        </g>
      )}
    </g>
  );
}

type Side = "left" | "centre" | "right";

/**
 * SVG text in the reader's language. `side` says which edge of the text sits at x,
 * whatever the script's direction; Arabic is never letter-spaced (it would break the joins).
 */
export function SvgText({
  side = "centre",
  letterSpacing,
  children,
  ...rest
}: Omit<SVGProps<SVGTextElement>, "textAnchor" | "direction"> & { side?: Side }) {
  const rtl = useLocale() === "ar";
  const anchor = side === "centre" ? "middle" : (side === "left") !== rtl ? "start" : "end";
  return (
    <text
      {...rest}
      textAnchor={anchor}
      direction={rtl ? "rtl" : "ltr"}
      letterSpacing={rtl ? undefined : letterSpacing}
    >
      {children}
    </text>
  );
}

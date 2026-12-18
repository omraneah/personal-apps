import { baseName, spokenName, type Accidental, type NameStyle, type Note } from "../_lib/music";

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

/** A note name in HTML: "Mi" plus a drawn accidental, read aloud as "Mi half-flat". */
export function NoteName({ note, style, className = "" }: { note: Note; style: NameStyle; className?: string }) {
  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <span className="sr-only">{spokenName(note, style)}</span>
      <span aria-hidden>{baseName(note, style)}</span>
      {note.accidental !== "natural" && (
        <svg aria-hidden viewBox="-1.5 -10.5 7.5 12.5" className="ml-[0.05em] h-[0.8em] w-[0.48em] overflow-visible">
          <AccidentalShape accidental={note.accidental} />
        </svg>
      )}
    </span>
  );
}

// Approximate advance widths (in em) so SVG labels can be centred without measuring text.
const NAME_WIDTH: Record<string, number> = { Do: 1.3, Ré: 1.18, Mi: 1.1, Fa: 1.08, Sol: 1.45, La: 1.1, Si: 0.88 };

/** A note name centred on (x, y-baseline) inside an SVG. Colour comes from the parent's `color`. */
export function SvgNoteName({
  note,
  style,
  x,
  y,
  size,
}: {
  note: Note;
  style: NameStyle;
  x: number;
  y: number;
  size: number;
}) {
  const name = baseName(note, style);
  const textWidth = (NAME_WIDTH[name] ?? 0.66 * name.length) * size;
  const glyphWidth = note.accidental === "natural" ? 0 : size * 0.52;
  const left = x - (textWidth + glyphWidth) / 2;
  return (
    <g aria-hidden pointerEvents="none">
      <text x={left} y={y} fontSize={size} fontWeight={600} className="fill-current">
        {name}
      </text>
      {glyphWidth > 0 && (
        <g transform={`translate(${left + textWidth + size * 0.05} ${y}) scale(${size / 10})`}>
          <AccidentalShape accidental={note.accidental} />
        </g>
      )}
    </g>
  );
}

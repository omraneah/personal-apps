"use client";

import type { ReactNode } from "react";
import { AJNAS, toneOfDegree, type Maqam, type Tone } from "../_lib/maqamat";
import { inTones } from "../_lib/music";
import type { Iqa } from "../_lib/rhythms";
import { NoteName } from "./glyphs";
import { useNameStyle } from "./hooks";

export type View = "neck" | "play" | "rhythm";

export function TheoryPanel({
  view,
  maqam,
  iqa,
  onClose,
}: {
  view: View;
  /** The maqam in focus: the selected one on the Neck tab, the lesson's on Play along. */
  maqam?: Maqam;
  iqa: Iqa;
  onClose: () => void;
}) {
  return (
    <aside
      aria-label="Theory"
      className="rounded-2xl border border-line bg-panel/90 p-5 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:w-[360px] lg:shrink-0 lg:overflow-y-auto"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Theory</h2>
        <button type="button" onClick={onClose} className="text-sm text-faint hover:text-ink">
          Hide
        </button>
      </div>

      {view === "neck" && (
        <>
          <ReadingTheNeck />
          {maqam && <MaqamCard maqam={maqam} />}
          <Ajnas />
          <QuarterTones />
        </>
      )}
      {view === "play" && (
        <>
          <Practice />
          <Risha />
          {maqam && <MaqamCard maqam={maqam} />}
        </>
      )}
      {view === "rhythm" && (
        <>
          <DumTak />
          <IqaCard iqa={iqa} />
        </>
      )}
      <Glossary />
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-line pt-4">
      <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-faint">{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-dim [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}

function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ReadingTheNeck() {
  return (
    <Section title="Reading the neck">
      <Points
        items={[
          <>
            <strong>Six courses.</strong> Courses 1–5 are pairs of strings played as one; course 6, the bass, is
            single (some ouds pair it too).
          </>,
          <>
            <strong>Arabic tuning</strong>, course 1 → 6: Do · Sol · Ré · La · Fa · Do. Neighbours are a fourth
            apart, except La–Fa: a major third.
          </>,
          <>
            <strong>No frets.</strong> The dot is where the fingertip goes. Move a few millimetres and the note
            changes; that is how quarter-tones live on the oud.
          </>,
          <>
            <strong>Fingers:</strong> 1 index · 2 middle · 3 ring · 4 little. In first position, 1 takes the tone, 2
            the minor third, 3 the major third. The fourth is usually the next course, open.
          </>,
          <>Bass course on top, as it sits when you hold the oud. Use Flip in the header to reverse it.</>,
        ]}
      />
    </Section>
  );
}

const CHIP_TONE: Record<Tone, string> = {
  tonic: "bg-tonic text-night",
  lower: "bg-lower text-night",
  upper: "bg-upper text-night",
  pivot: "bg-linear-to-r from-lower from-50% to-upper to-50% text-night",
  plain: "bg-raised text-ink",
};

function MaqamCard({ maqam }: { maqam: Maqam }) {
  const style = useNameStyle();
  return (
    <Section title={`Maqam ${maqam.name}`}>
      <p className="flex items-baseline gap-2">
        <span className="font-arabic text-2xl text-upper">{maqam.arabic}</span>
        <span>{maqam.feel}</span>
      </p>
      <div className="flex flex-wrap gap-1">
        {maqam.ascending.map((n, degree) => (
          <NoteName
            key={degree}
            note={n}
            style={style}
            className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${CHIP_TONE[toneOfDegree(maqam, degree)]}`}
          />
        ))}
      </div>
      <Points
        items={[
          <>
            <strong>Lower jins:</strong> {maqam.lower.name}. <strong>Upper jins:</strong> {maqam.upper.name}, from
            the ghammaz.
          </>,
          ...maqam.points,
        ]}
      />
    </Section>
  );
}

function Ajnas() {
  const widest = 5;
  return (
    <Section title="The building blocks (ajnas)">
      <p>A maqam is two ajnas stacked. Learn these shapes and every maqam becomes a combination.</p>
      <ul className="space-y-2.5">
        {AJNAS.map((jins) => {
          const span = jins.steps.reduce((a, b) => a + b, 0);
          return (
            <li key={jins.name} className="grid grid-cols-[124px_1fr] items-center gap-3">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-ink">{jins.name}</span>
                <span className="font-arabic text-base text-faint">{jins.arabic}</span>
              </span>
              <span className="flex h-6 gap-0.5" style={{ width: `${(span / widest) * 100}%` }}>
                {jins.steps.map((s, i) => (
                  <span
                    key={i}
                    style={{ flexGrow: s }}
                    className={`flex items-center justify-center rounded text-[11px] font-semibold ${
                      s >= 3 ? "bg-hot/80 text-night" : s % 1 !== 0 ? "bg-lower/70 text-night" : "bg-raised text-dim"
                    }`}
                  >
                    {inTones(s)}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-faint">Width = distance. Teal steps contain a quarter-tone.</p>
    </Section>
  );
}

function QuarterTones() {
  return (
    <Section title="Between the piano keys">
      <Points
        items={[
          <>
            Arabic music uses notes the piano doesn&apos;t have. The <strong>half-flat</strong> is drawn as a flat
            with a stroke through it.
          </>,
          <>
            Here they sit exactly halfway. In practice the pitch shifts with region and maqam: your ear and a
            teacher have the final word.
          </>,
        ]}
      />
    </Section>
  );
}

function Practice() {
  return (
    <Section title="How to practise a lesson">
      <ol className="space-y-2">
        {[
          ["Listen", "Hear it and follow the dots. Sing along if you can."],
          ["Play along", "The oud guides quietly while you play with it."],
          ["Solo", "Only the click and the moving map. You carry the melody."],
        ].map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-raised text-[11px] text-ink">
              {i + 1}
            </span>
            <span>
              <strong>{title}.</strong> {text}
            </span>
          </li>
        ))}
      </ol>
      <p>Slow it down until every note is clean, then raise the tempo a few bpm at a time.</p>
    </Section>
  );
}

function Risha() {
  return (
    <Section title="The risha (plectrum)">
      <Points
        items={[
          <>
            <em>Risha</em> means feather. Hold it between thumb and index, with a little of the tip showing.
          </>,
          <>
            <strong>↓ down-stroke on the beat, ↑ up-stroke between beats.</strong> The arrows on each note follow
            that rule.
          </>,
          <>Strike both strings of a course together; keep the motion small, from the wrist.</>,
          <>Posture and grip are hard to self-correct: one session with a teacher pays off early.</>,
        ]}
      />
    </Section>
  );
}

function DumTak() {
  return (
    <Section title="Dum and tak">
      <Points
        items={[
          <>
            <strong>Dum</strong>: deep, struck in the centre of the drum. <strong>Tak</strong>: high and dry, struck
            at the rim.
          </>,
          <>
            An <strong>iqa&apos;</strong> is a cycle of dums, taks and silences that repeats under the melody.
          </>,
          <>Say it before you play it: speak the syllables in time, then tap them on a table.</>,
        ]}
      />
    </Section>
  );
}

function IqaCard({ iqa }: { iqa: Iqa }) {
  return (
    <Section title={`${iqa.name} · ${iqa.meter}`}>
      <p className="flex items-baseline gap-2">
        <span className="font-arabic text-2xl text-upper">{iqa.arabic}</span>
        <span>{iqa.feel}</span>
      </p>
    </Section>
  );
}

const GLOSSARY: [string, string, string][] = [
  ["Maqam", "مقام", "A melodic mode: a scale plus the habits of how melodies move through it."],
  ["Jins", "جنس", "A 3–5 note building block (plural ajnas). Maqamat are built by stacking them."],
  ["Ghammaz", "غماز", "The pivot note where the upper jins starts; melodies often rest there."],
  ["Sayr", "سير", "The typical path a melody takes through a maqam."],
  ["Iqa'", "إيقاع", "A rhythmic cycle of dum, tak and rests."],
  ["Taqsim", "تقسيم", "An improvised, unmetered exploration of a maqam."],
  ["Tarab", "طرب", "The deep emotional state good music brings to its listeners."],
  ["Risha", "ريشة", "The plectrum."],
];

function Glossary() {
  return (
    <details className="group mt-5 border-t border-line pt-4">
      <summary className="cursor-pointer list-none text-[11px] font-medium uppercase tracking-[0.16em] text-faint hover:text-dim">
        Glossary <span className="inline-block transition group-open:rotate-90">›</span>
      </summary>
      <dl className="mt-3 space-y-2.5 text-sm">
        {GLOSSARY.map(([term, arabic, meaning]) => (
          <div key={term}>
            <dt className="flex items-baseline gap-2 text-ink">
              {term} <span className="font-arabic text-base text-faint">{arabic}</span>
            </dt>
            <dd className="text-dim">{meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

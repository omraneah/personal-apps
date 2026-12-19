"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getEngine } from "../_lib/audio";
import type { NeckMark } from "../_lib/maqamat";
import { COURSES, NECK_SPAN, courseOf, pitchAt, spell, type Position } from "../_lib/music";
import { Eyebrow, Panel } from "./controls";
import { NoteName } from "./glyphs";
import { useText } from "./hooks";
import { Neck } from "./neck";
import { OudFigure } from "./oud-figure";

const TEXT = {
  en: {
    title: "Meet the oud",
    subtitle: "Where everything is, where your hands go, and where each note lives.",
    figureHint: "Tap a string to hear it open · bass course on top, as the oud sits when you hold it",
    tuning: "Arabic tuning, bass to treble:",
    neck: "The neck, close up · every spot in first position",
    neckHint: "Bright: natural notes · faded: sharps and flats · small number: which finger · tap any spot to hear it",
    cards: [
      {
        title: "Hold it",
        points: [
          "Sit upright; the bowl rests on your right thigh, the soundboard faces out.",
          "The neck points left and a little up. The left hand doesn't carry it.",
          "Your right forearm lies on the top edge of the body and keeps it steady.",
        ],
      },
      {
        title: "Left hand",
        points: [
          "Thumb behind the neck, roughly under finger 2 (the dashed oval).",
          "Fingers arch over from below and press with the tip, right on the dot.",
          "1 index · 2 middle · 3 ring · 4 little.",
          "No frets: a few millimetres change the note.",
        ],
      },
      {
        title: "Right hand",
        points: [
          "The risha sits between thumb and index, a little of the tip showing.",
          "Strike over the pickguard, between the big rosette and the bridge.",
          "↓ toward the floor on the beat, ↑ back up between beats.",
          "Hit both strings of a pair together.",
        ],
      },
    ],
  },
  ar: {
    title: "تعرّف على العود",
    subtitle: "أين كل جزء، وأين تضع يديك، وأين تسكن كل نوتة.",
    figureHint: "اضغط وترًا لتسمعه مطلقًا · الوتر الغليظ في الأعلى، كما يكون العود حين تحمله",
    tuning: "الدوزان العربي، من الغليظ إلى الحاد:",
    neck: "الزند عن قرب · كل الأماكن في الوضعية الأولى",
    neckHint: "الساطعة: النوتات الطبيعية · الباهتة: الدييز والبيمول · الرقم الصغير: أي إصبع · اضغط أي مكان لتسمعه",
    cards: [
      {
        title: "طريقة الحمل",
        points: [
          "اجلس مستقيمًا؛ ظهر العود على فخذك الأيمن، والوجه إلى الخارج.",
          "الزند يتجه يسارًا ومائلًا قليلًا إلى الأعلى. اليد اليسرى لا تحمله.",
          "ساعدك الأيمن يرتكز على الحافة العليا للصندوق ويثبّته.",
        ],
      },
      {
        title: "اليد اليسرى",
        points: [
          "الإبهام خلف الزند، تقريبًا تحت الإصبع 2 (الشكل المتقطع).",
          "الأصابع تنحني من الأسفل وتضغط برؤوسها، على النقطة تمامًا.",
          "1 السبابة · 2 الوسطى · 3 البنصر · 4 الخنصر.",
          "لا دساتين: بضعة مليمترات تغيّر النوتة.",
        ],
      },
      {
        title: "اليد اليمنى",
        points: [
          "الريشة بين الإبهام والسبابة، ويظهر قليل من طرفها.",
          "اضرب فوق واقية الريشة، بين الشمسية الكبيرة والفرس.",
          "↓ نزولًا نحو الأرض على النبضة، ↑ صعودًا بين النبضات.",
          "اضرب وتري الزوج معًا.",
        ],
      },
    ],
  },
};

/** Every spot of first position, named the everyday way: naturals bright, sharps and flats faded. */
const ALL_SPOTS: NeckMark[] = COURSES.flatMap((course) =>
  Array.from({ length: NECK_SPAN + 1 }, (_, offset) => {
    const position: Position = { course: course.number, offset };
    const note = spell(pitchAt(position));
    return { position, note, tone: "plain" as const, soft: note.accidental !== "natural" };
  }),
);

export function OudView({ flipped }: { flipped: boolean }) {
  const t = useText(TEXT);
  const [active, setActive] = useState<Position | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const bassFirst = useMemo(() => [...COURSES].reverse(), []);

  const hear = (position: Position) => {
    const engine = getEngine();
    engine.pluck(pitchAt(position), engine.now(), { doubled: courseOf(position.course).doubled });
    setActive(position);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(null), 1400);
  };

  return (
    <div className="space-y-5">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight">{t.title}</h2>
        <p className="mt-1 text-dim">{t.subtitle}</p>
      </div>

      <Panel className="p-3 sm:p-5">
        {/* Phones scroll the labelled drawing sideways rather than shrink its labels out of reach. */}
        <div dir="ltr" className="overflow-x-auto">
          <div className="min-w-[680px] md:min-w-0">
            <OudFigure labelled marks={ALL_SPOTS} active={active} flipped={flipped} onPick={hear} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-1 text-xs text-faint">
          <span>{t.figureHint}</span>
          <span className="flex flex-wrap items-baseline gap-2">
            {t.tuning}
            <span className="flex gap-2 text-sm font-semibold text-ink">
              {bassFirst.map((c) => (
                <NoteName key={c.number} note={c.open} />
              ))}
            </span>
          </span>
        </div>
      </Panel>

      <Panel className="p-3 sm:p-4">
        <div className="mb-2 px-1">
          <Eyebrow>{t.neck}</Eyebrow>
        </div>
        <Neck marks={ALL_SPOTS} active={active} flipped={flipped} fingerBadges onPick={hear} />
        <p className="mt-2 px-1 text-xs text-faint">{t.neckHint}</p>
      </Panel>

      <div className="grid gap-4 md:grid-cols-3">
        {t.cards.map((card) => (
          <Panel key={card.title} className="p-5">
            <Eyebrow>{card.title}</Eyebrow>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-dim">
              {card.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-hot" />
                  {point}
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}

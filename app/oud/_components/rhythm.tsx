"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getEngine } from "../_lib/audio";
import { nameIn } from "../_lib/i18n";
import { IQAAT, countLabel, iqaLength, type Hit, type Iqa } from "../_lib/rhythms";
import type { Cue } from "../_lib/transport";
import { Eyebrow, Panel, PlayButton, Tempo } from "./controls";
import { useLocale, usePlayback, useSpaceToggle, useText } from "./hooks";

const TEXT = {
  en: {
    tabs: "Iqa'",
    dum: "Dum",
    tak: "Tak",
    cycle: (name: string) => `${name} cycle`,
    play: (name: string) => `Play ${name}`,
    count: "Count it · say it",
    tap: "Tap along · keys D and T",
    dumHint: "low · centre · D",
    takHint: "high · rim · T",
  },
  ar: {
    tabs: "الإيقاع",
    dum: "دُم",
    tak: "تَك",
    cycle: (name: string) => `دورة ${name}`,
    play: (name: string) => `اعزف ${name}`,
    count: "عُدّ · قُل",
    tap: "انقر معه · المفتاحان D و T",
    dumHint: "غليظ · الوسط · D",
    takHint: "حاد · الحافة · T",
  },
};

export function Rhythm({ iqa, onSelect }: { iqa: Iqa; onSelect: (id: string) => void }) {
  const t = useText(TEXT);
  const locale = useLocale();
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label={t.tabs} className="flex flex-wrap gap-2">
        {IQAAT.map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            aria-selected={i.id === iqa.id}
            onClick={() => onSelect(i.id)}
            className={`flex items-baseline gap-2 rounded-xl border px-4 py-2 transition ${
              i.id === iqa.id ? "border-upper bg-upper/10 text-ink" : "border-line text-dim hover:border-dim hover:text-ink"
            }`}
          >
            <span className="font-medium">{nameIn(i, locale)}</span>
            <span className="text-xs text-faint">{i.meter}</span>
            {locale === "ar" ? (
              <span className="text-xs text-faint">{i.name}</span>
            ) : (
              <span className="font-arabic text-lg leading-none text-upper/80">{i.arabic}</span>
            )}
          </button>
        ))}
      </div>
      <RhythmPlayer key={iqa.id} iqa={iqa} />
    </div>
  );
}

const SIZE = 360;
const C = SIZE / 2;
const RADIUS = 124;

const HIT_STYLE: Record<Hit, { r: number; fill: string }> = {
  dum: { r: 27, fill: "fill-upper" },
  tak: { r: 19, fill: "fill-lower" },
  rest: { r: 5, fill: "fill-line" },
};

const round = (n: number) => Math.round(n * 100) / 100;

function RhythmPlayer({ iqa }: { iqa: Iqa }) {
  const t = useText(TEXT);
  const locale = useLocale();
  const name = nameIn(iqa, locale);
  const say = (hit: Hit) => (hit === "dum" ? t.dum : hit === "tak" ? t.tak : "–");
  const [bpm, setBpm] = useState(iqa.bpm);
  const [step, setStep] = useState(-1);
  const [struck, setStruck] = useState<Hit | null>(null);
  const needle = useRef<SVGGElement>(null);
  const strikeTimer = useRef<number | undefined>(undefined);
  const { playing, start, stop, setBpm: retime } = usePlayback();
  const length = iqaLength(iqa);
  const steps = iqa.pattern.length;

  const cues = useMemo<Cue[]>(
    () =>
      iqa.pattern.flatMap((hit, i): Cue[] =>
        hit === "rest"
          ? []
          : [
              {
                beat: i / iqa.stepsPerBeat,
                play: (when, _spb, out) =>
                  hit === "dum" ? getEngine().dum(when, 0.85, out.drum) : getEngine().tak(when, 0.6, out.drum),
              },
            ],
      ),
    [iqa],
  );

  const turn = (fraction: number) => needle.current?.setAttribute("transform", `rotate(${fraction * 360} ${C} ${C})`);

  const toggle = () => {
    if (playing) {
      stop();
      setStep(-1);
      turn(0);
      return;
    }
    start(
      { bpm, lengthBeats: length, cues, loop: () => true },
      {
        onFrame: (beat) => {
          if (beat < 0) return;
          const b = beat % length;
          turn(b / length);
          setStep(Math.floor(b * iqa.stepsPerBeat));
        },
      },
    );
  };

  useSpaceToggle(toggle);

  const strike = (hit: Exclude<Hit, "rest">) => {
    const engine = getEngine();
    if (hit === "dum") engine.dum(engine.now());
    else engine.tak(engine.now());
    setStruck(hit);
    window.clearTimeout(strikeTimer.current);
    strikeTimer.current = window.setTimeout(() => setStruck(null), 120);
  };

  // Tap along from the keyboard: D for dum, T for tak.
  const strikeRef = useRef(strike);
  useEffect(() => {
    strikeRef.current = strike;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || (event.target as HTMLElement | null)?.closest("input, textarea")) return;
      if (event.key === "d" || event.key === "D") strikeRef.current("dum");
      if (event.key === "t" || event.key === "T") strikeRef.current("tak");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(strikeTimer.current);
    };
  }, []);

  const angle = (i: number) => ((-90 + (i * 360) / steps) * Math.PI) / 180;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,400px)_1fr]">
      <Panel className="flex flex-col items-center p-4">
        <svg direction="ltr" viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[380px]" role="img" aria-label={t.cycle(name)}>
          <circle cx={C} cy={C} r={RADIUS} className="fill-none stroke-line" strokeWidth={1.5} />
          {iqa.pattern.map((hit, i) => {
            const a = angle(i);
            const x = round(C + RADIUS * Math.cos(a));
            const y = round(C + RADIUS * Math.sin(a));
            const look = HIT_STYLE[hit];
            const on = i === step;
            const beatStart = i % iqa.stepsPerBeat === 0;
            return (
              <g key={i}>
                {beatStart && (
                  <text
                    x={round(C + (RADIUS + 44) * Math.cos(a))}
                    y={round(C + (RADIUS + 44) * Math.sin(a) + 4)}
                    textAnchor="middle"
                    fontSize={12}
                    className={on ? "fill-hot" : "fill-faint"}
                  >
                    {i / iqa.stepsPerBeat + 1}
                  </text>
                )}
                {on && <circle cx={x} cy={y} r={look.r + 8} className="fill-hot" opacity={0.22} />}
                <circle cx={x} cy={y} r={on && hit !== "rest" ? look.r + 3 : look.r} className={look.fill} />
                {hit !== "rest" && (
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={hit === "dum" ? 12 : 10} fontWeight={700} className="fill-night">
                    {say(hit)}
                  </text>
                )}
              </g>
            );
          })}
          <g ref={needle} transform={`rotate(0 ${C} ${C})`}>
            <line x1={C} y1={C} x2={C} y2={C - RADIUS + 36} className="stroke-hot" strokeWidth={3} strokeLinecap="round" />
          </g>
          <circle cx={C} cy={C} r={7} className="fill-hot" />
          <text x={C} y={C + 40} textAnchor="middle" fontSize={13} className="fill-dim">
            {iqa.meter}
          </text>
        </svg>
        <div className="mt-2 flex items-center gap-4">
          <PlayButton playing={playing} onClick={toggle} label={t.play(name)} />
          <Tempo bpm={bpm} min={40} max={240} onChange={(value) => { setBpm(value); retime(value); }} />
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel className="p-5">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-3xl font-semibold tracking-tight">{name}</h2>
            {locale === "ar" ? (
              <span className="text-base text-faint">{iqa.name}</span>
            ) : (
              <span className="font-arabic text-3xl text-upper">{iqa.arabic}</span>
            )}
          </div>
          <p className="mt-1 text-dim">{iqa.feel[locale]}</p>
        </Panel>

        <Panel className="p-5">
          <Eyebrow>{t.count}</Eyebrow>
          {/* The cycle reads left to right in both languages, like the circle's clockwise turn. */}
          <div dir="ltr" className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps}, minmax(0, 1fr))` }}>
            {iqa.pattern.map((hit, i) => (
              <div
                key={i}
                className={`flex h-16 flex-col items-center justify-center rounded-lg transition ${
                  hit === "dum" ? "bg-upper text-night" : hit === "tak" ? "bg-lower text-night" : "bg-raised/60 text-faint"
                } ${i === step ? "ring-2 ring-hot ring-offset-2 ring-offset-panel" : ""}`}
              >
                <span className="text-sm font-bold">{say(hit)}</span>
                <span className="text-[10px] opacity-70">{countLabel(iqa, i, locale)}</span>
              </div>
            ))}
          </div>
          {/* One element per syllable: joined into one string, Arabic words would be reordered right to left. */}
          <p dir="ltr" className={`mt-4 flex flex-wrap gap-x-3 text-sm text-dim ${locale === "ar" ? "" : "font-mono tracking-wide"}`}>
            {iqa.pattern.map((hit, i) => (
              <span key={i}>{say(hit)}</span>
            ))}
          </p>
        </Panel>

        <Panel className="p-5">
          <Eyebrow>{t.tap}</Eyebrow>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {(["dum", "tak"] as const).map((hit) => (
              <button
                key={hit}
                type="button"
                onPointerDown={() => strike(hit)}
                onClick={(event) => {
                  if (event.detail === 0) strike(hit); // keyboard activation; pointers already struck on down
                }}
                className={`flex h-24 flex-col items-center justify-center rounded-2xl text-night transition active:scale-95 ${
                  hit === "dum" ? "bg-upper" : "bg-lower"
                } ${struck === hit ? "scale-95 brightness-125" : ""}`}
              >
                <span className="text-2xl font-bold">{say(hit)}</span>
                <span className="text-xs opacity-70">{hit === "dum" ? t.dumHint : t.takHint}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

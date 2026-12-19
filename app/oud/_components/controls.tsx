"use client";

import type { ReactNode } from "react";
import { useText } from "./hooks";

const TEXT = {
  en: { stop: "Stop", slower: "Slower", faster: "Faster", tempo: "Tempo", bpm: "bpm" },
  ar: { stop: "إيقاف", slower: "أبطأ", faster: "أسرع", tempo: "السرعة", bpm: "ن/د" },
};

export function PlayButton({ playing, onClick, label }: { playing: boolean; onClick: () => void; label: string }) {
  const t = useText(TEXT);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? t.stop : label}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-hot text-night shadow-[0_0_32px_-4px_var(--hot)] transition hover:brightness-110 active:scale-95"
    >
      {/* Media icons keep their direction in Arabic, as players everywhere do. */}
      {playing ? (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 20" className="ml-0.5 h-6 w-6" aria-hidden>
          <path d="M6 3.5v13l11-6.5z" fill="currentColor" />
        </svg>
      )}
    </button>
  );
}

export interface Option<T extends string> {
  value: T;
  label: ReactNode;
  /** For options whose label is in another language than the page (the language switch). */
  lang?: string;
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-line bg-night/60 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          lang={option.lang}
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1.5 text-sm transition ${
            option.value === value ? "bg-ink font-medium text-night" : "text-dim hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        on ? "border-ink bg-ink font-medium text-night" : "border-line text-dim hover:border-dim hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function Tempo({
  bpm,
  onChange,
  min = 40,
  max = 180,
}: {
  bpm: number;
  onChange: (bpm: number) => void;
  min?: number;
  max?: number;
}) {
  const t = useText(TEXT);
  const set = (value: number) => onChange(Math.min(max, Math.max(min, Math.round(value))));
  const step = "flex h-8 w-8 items-center justify-center rounded-full border border-line text-dim hover:text-ink";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={t.slower} onClick={() => set(bpm - 4)} className={step}>
        −
      </button>
      <input
        type="range"
        aria-label={t.tempo}
        min={min}
        max={max}
        value={bpm}
        onChange={(event) => set(Number(event.target.value))}
        className="oud-range w-28 sm:w-36"
      />
      <button type="button" aria-label={t.faster} onClick={() => set(bpm + 4)} className={step}>
        +
      </button>
      <span className="min-w-16 text-sm tabular-nums text-dim">
        <span className="font-semibold text-ink">{bpm}</span> {t.bpm}
      </span>
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-panel ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-faint">{children}</p>;
}

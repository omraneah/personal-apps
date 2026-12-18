"use client";

import Link from "next/link";
import { LESSONS, lessonById } from "../_lib/lessons";
import { MAQAMAT, maqamById, type MaqamId } from "../_lib/maqamat";
import type { NameStyle } from "../_lib/music";
import { IQAAT, iqaById } from "../_lib/rhythms";
import { Chip, Segmented } from "./controls";
import { Explorer } from "./explorer";
import { NameStyleContext, usePersistentState } from "./hooks";
import { PlayAlong } from "./play-along";
import { Rhythm } from "./rhythm";
import { TheoryPanel, type View } from "./theory";

const VIEWS: { id: View; label: string }[] = [
  { id: "neck", label: "Neck & maqamat" },
  { id: "play", label: "Play along" },
  { id: "rhythm", label: "Rhythm" },
];

export function OudApp() {
  const [storedView, setView] = usePersistentState<View>("oud:view", "neck");
  const [names, setNames] = usePersistentState<NameStyle>("oud:names", "solfege");
  const [theory, setTheory] = usePersistentState("oud:theory", true);
  const [flipped, setFlipped] = usePersistentState("oud:flipped", false);
  const [maqamId, setMaqamId] = usePersistentState<string>("oud:maqam", MAQAMAT[0].id);
  const [lessonId, setLessonId] = usePersistentState<string>("oud:lesson", LESSONS[0].id);
  const [iqaId, setIqaId] = usePersistentState<string>("oud:iqa", IQAAT[0].id);

  // Stored ids can outlive the content they point to: fall back to the first item.
  const view = VIEWS.some((v) => v.id === storedView) ? storedView : "neck";
  const maqam = maqamById(maqamId) ?? MAQAMAT[0];
  const lesson = lessonById(lessonId) ?? LESSONS[0];
  const iqa = iqaById(iqaId) ?? IQAAT[0];
  const lessonMaqam = lesson.maqamId ? maqamById(lesson.maqamId) : undefined;

  return (
    <NameStyleContext value={names}>
      <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-arabic text-5xl leading-none text-upper" aria-hidden>
              عود
            </span>
            <div>
              <h1 className="text-lg font-semibold leading-tight">Oud</h1>
              <p className="text-xs text-faint">Learn it by sight and by ear</p>
            </div>
          </div>

          <nav role="tablist" aria-label="Sections" className="flex gap-1 rounded-full border border-line bg-panel p-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={v.id === view}
                onClick={() => setView(v.id)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  v.id === view ? "bg-hot font-semibold text-night" : "text-dim hover:text-ink"
                }`}
              >
                {v.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Note names"
              value={names}
              onChange={setNames}
              options={[
                { value: "solfege", label: "Do Ré Mi" },
                { value: "letters", label: "C D E" },
              ]}
            />
            <Chip on={flipped} onClick={() => setFlipped(!flipped)}>
              ⇅ Flip
            </Chip>
            <Chip on={theory} onClick={() => setTheory(!theory)}>
              Theory
            </Chip>
          </div>
        </header>

        <div className="mt-7 flex flex-col gap-6 lg:flex-row lg:items-start">
          <main className="min-w-0 flex-1">
            {view === "neck" && (
              <Explorer maqam={maqam} onSelect={(id: MaqamId) => setMaqamId(id)} flipped={flipped} />
            )}
            {view === "play" && <PlayAlong lesson={lesson} onSelect={setLessonId} flipped={flipped} />}
            {view === "rhythm" && <Rhythm iqa={iqa} onSelect={setIqaId} />}
          </main>
          {theory && (
            <TheoryPanel
              view={view}
              maqam={view === "play" ? lessonMaqam : maqam}
              iqa={iqa}
              onClose={() => setTheory(false)}
            />
          )}
        </div>

        <footer className="mt-10 flex flex-wrap justify-between gap-2 border-t border-line pt-4 text-xs text-faint">
          <span>Sounds are synthesized, with quarter-tones exactly halfway. Tune your oud with a real tuner.</span>
          <Link href="/" className="hover:text-dim">
            ← All apps
          </Link>
        </footer>
      </div>
    </NameStyleContext>
  );
}

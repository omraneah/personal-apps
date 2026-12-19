"use client";

import Link from "next/link";
import type { Locale } from "../_lib/i18n";
import { LESSONS, lessonById } from "../_lib/lessons";
import { MAQAMAT, maqamById, type MaqamId } from "../_lib/maqamat";
import type { NameStyle } from "../_lib/music";
import { IQAAT, iqaById } from "../_lib/rhythms";
import { Chip, Segmented } from "./controls";
import { Explorer } from "./explorer";
import { LocaleContext, NameStyleContext, usePersistentState } from "./hooks";
import { OudView } from "./oud-view";
import { PlayAlong } from "./play-along";
import { Rhythm } from "./rhythm";
import { TheoryPanel, type View } from "./theory";

const VIEW_IDS: View[] = ["oud", "neck", "play", "rhythm"];

const TEXT = {
  en: {
    title: "Oud",
    tagline: "Learn it by sight and by ear",
    sections: "Sections",
    views: { oud: "The oud", neck: "Neck & maqamat", play: "Play along", rhythm: "Rhythm" } satisfies Record<View, string>,
    names: "Note names",
    solfege: "Do Ré Mi",
    language: "Language",
    flip: "⇅ Flip",
    theory: "Theory",
    footer: "Sounds are synthesized, with quarter-tones exactly halfway. Tune your oud with a real tuner.",
    back: "← All apps",
  },
  ar: {
    title: "تعلّم العود",
    tagline: "بالعين والأذن",
    sections: "الأقسام",
    views: { oud: "العود", neck: "الزند والمقامات", play: "اعزف معي", rhythm: "الإيقاع" } satisfies Record<View, string>,
    names: "أسماء النوتات",
    solfege: "دو ري مي",
    language: "اللغة",
    flip: "⇅ اقلب",
    theory: "النظرية",
    footer: "الأصوات مُركَّبة إلكترونيًا، وأرباع الصوت في المنتصف تمامًا. اضبط عودك بجهاز دوزان حقيقي.",
    back: "→ كل التطبيقات",
  },
};

export function OudApp() {
  const [storedLocale, setLocale] = usePersistentState<Locale>("oud:lang", "en");
  const [storedView, setView] = usePersistentState<View>("oud:view", "oud");
  const [names, setNames] = usePersistentState<NameStyle>("oud:names", "solfege");
  const [theory, setTheory] = usePersistentState("oud:theory", true);
  const [flipped, setFlipped] = usePersistentState("oud:flipped", false);
  const [maqamId, setMaqamId] = usePersistentState<string>("oud:maqam", MAQAMAT[0].id);
  const [lessonId, setLessonId] = usePersistentState<string>("oud:lesson", LESSONS[0].id);
  const [iqaId, setIqaId] = usePersistentState<string>("oud:iqa", IQAAT[0].id);

  // Stored ids can outlive the content they point to: fall back to the first item.
  const locale: Locale = storedLocale === "ar" ? "ar" : "en";
  const view = VIEW_IDS.includes(storedView) ? storedView : "oud";
  const maqam = maqamById(maqamId) ?? MAQAMAT[0];
  const lesson = lessonById(lessonId) ?? LESSONS[0];
  const iqa = iqaById(iqaId) ?? IQAAT[0];
  const lessonMaqam = lesson.maqamId ? maqamById(lesson.maqamId) : undefined;
  const t = TEXT[locale];

  return (
    <LocaleContext value={locale}>
      <NameStyleContext value={names}>
        {/* Arabic turns the page right to left; the pictures of the instrument and of time keep their direction. */}
        <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-arabic text-5xl leading-none text-upper" aria-hidden>
                عود
              </span>
              <div>
                <h1 className="text-lg font-semibold leading-tight">{t.title}</h1>
                <p className="text-xs text-faint">{t.tagline}</p>
              </div>
            </div>

            <nav role="tablist" aria-label={t.sections} className="flex flex-wrap gap-1 rounded-3xl border border-line bg-panel p-1">
              {VIEW_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={id === view}
                  onClick={() => setView(id)}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    id === view ? "bg-hot font-semibold text-night" : "text-dim hover:text-ink"
                  }`}
                >
                  {t.views[id]}
                </button>
              ))}
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label={t.names}
                value={names}
                onChange={setNames}
                options={[
                  { value: "solfege", label: t.solfege },
                  { value: "letters", label: "C D E", lang: "en" },
                ]}
              />
              <Chip on={flipped} onClick={() => setFlipped(!flipped)}>
                {t.flip}
              </Chip>
              <Chip on={theory} onClick={() => setTheory(!theory)}>
                {t.theory}
              </Chip>
              <Segmented
                label={t.language}
                value={locale}
                onChange={setLocale}
                options={[
                  { value: "en", label: "EN", lang: "en" },
                  { value: "ar", label: "عربي", lang: "ar" },
                ]}
              />
            </div>
          </header>

          <div className="mt-7 flex flex-col gap-6 xl:flex-row xl:items-start">
            <main className="min-w-0 flex-1">
              {view === "oud" && <OudView flipped={flipped} />}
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
            <span>{t.footer}</span>
            <Link href="/" className="hover:text-dim">
              {t.back}
            </Link>
          </footer>
        </div>
      </NameStyleContext>
    </LocaleContext>
  );
}

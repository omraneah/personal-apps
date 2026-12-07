"use client";

import { useState, useTransition } from "react";
import { savePreferencesAction } from "@/app/journal/actions";
import { FONTS, THEMES, type FontId, type ThemeId } from "@/app/journal/_lib/themes";

export function AppearanceSettings({ theme, font }: { theme: ThemeId; font: FontId }) {
  const [currentTheme, setTheme] = useState(theme);
  const [currentFont, setFont] = useState(font);
  const [, startTransition] = useTransition();

  function pickTheme(id: ThemeId) {
    setTheme(id);
    journalRoot()?.setAttribute("data-theme", id); // instant; the server catches up
    startTransition(() => savePreferencesAction({ theme: id }));
  }

  function pickFont(id: FontId) {
    setFont(id);
    journalRoot()?.setAttribute("data-font", id);
    startTransition(() => savePreferencesAction({ font: id }));
  }

  return (
    <>
      <section>
        <h2 className="font-writing text-2xl tracking-tight text-ink">Theme</h2>
        <p className="mt-1 text-sm text-muted">The colour of the room you write in.</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTheme(t.id)}
              aria-pressed={currentTheme === t.id}
              className={`group rounded-2xl p-1 text-left transition ${currentTheme === t.id ? "ring-2 ring-accent" : "ring-1 ring-line hover:ring-muted"}`}
            >
              <ThemeSwatch id={t.id} />
              <span className="flex items-center justify-between px-2 pb-1 pt-2 text-sm">
                <span className="text-ink">{t.label}</span>
                <span className="text-xs text-muted">{t.scheme}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-writing text-2xl tracking-tight text-ink">Writing font</h2>
        <p className="mt-1 text-sm text-muted">Used for titles and entries. Menus stay as they are.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => pickFont(f.id)}
              aria-pressed={currentFont === f.id}
              className={`rounded-2xl bg-paper px-5 py-4 text-left transition ${currentFont === f.id ? "ring-2 ring-accent" : "ring-1 ring-line hover:ring-muted"}`}
            >
              <span data-font={f.id} className="block font-writing text-xl text-ink">
                The morning was quiet.
              </span>
              <span className="mt-1 block text-xs text-muted">
                {f.label} · {f.sample}
              </span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/** A miniature of the app painted in the theme's own palette. */
function ThemeSwatch({ id }: { id: ThemeId }) {
  return (
    <span data-theme={id} className="flex h-24 overflow-hidden rounded-xl bg-canvas">
      <span className="flex w-1/3 flex-col gap-1.5 border-r border-line bg-surface p-2">
        <span className="h-2 w-full rounded-sm bg-accent" />
        <span className="h-1.5 w-4/5 rounded-sm bg-line" />
        <span className="h-1.5 w-3/5 rounded-sm bg-line" />
        <span className="h-1.5 w-4/5 rounded-sm bg-line" />
      </span>
      <span className="flex flex-1 items-center justify-center p-2">
        <span className="flex h-full w-full flex-col gap-1.5 rounded-md bg-paper p-2">
          <span className="h-1.5 w-1/3 rounded-sm bg-accent/70" />
          <span className="h-2 w-2/3 rounded-sm bg-ink/80" />
          <span className="h-1 w-full rounded-sm bg-muted/40" />
          <span className="h-1 w-5/6 rounded-sm bg-muted/40" />
          <span className="h-1 w-4/6 rounded-sm bg-muted/40" />
        </span>
      </span>
    </span>
  );
}

const journalRoot = () => document.getElementById("journal-root");

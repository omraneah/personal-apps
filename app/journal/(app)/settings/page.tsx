import type { Metadata } from "next";
import Link from "next/link";
import { AppearanceSettings } from "@/app/journal/_components/appearance-settings";
import { ChevronLeftIcon } from "@/app/journal/_components/icons";
import { JournalSettings } from "@/app/journal/_components/journal-settings";
import { SignOutButton } from "@/app/journal/_components/sign-out-button";
import { getPreferences, listJournals } from "@/app/journal/_lib/entries";
import { requireUser } from "@/app/journal/_lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [prefs, journals] = await Promise.all([getPreferences(user.id), listJournals(user.id)]);
  const total = journals.reduce((n, j) => n + j.entryCount, 0);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-1 border-b border-line/70 bg-canvas/85 px-3 backdrop-blur md:px-6">
        <Link href="/journal/entries" aria-label="All entries" className="rounded-lg p-2 text-muted hover:bg-paper hover:text-ink md:hidden">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <h1 className="px-2 text-sm font-medium text-ink">Settings</h1>
      </header>

      <div className="mx-auto max-w-3xl space-y-12 px-5 py-10 md:px-10">
        <Section
          id="journals"
          title="Journals"
          hint="Keep separate journals for separate things. Each entry lives in one; deleting a journal moves its entries to the default."
        >
          <JournalSettings journals={journals} />
        </Section>

        <AppearanceSettings theme={prefs.theme} font={prefs.font} />

        <Section title="Your words" hint="Everything you write is yours. Take it anywhere, anytime.">
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">Download your journal</p>
              <p className="mt-1 text-sm text-muted">
                {total} {total === 1 ? "entry" : "entries"} · one Markdown file per entry, in a folder
                per journal, plus a JSON copy.
              </p>
            </div>
            <a
              href="/api/journal/export"
              download
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm font-medium text-ink transition hover:border-muted"
            >
              Download .zip
            </a>
          </div>
        </Section>

        <Section title="Account">
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email} · signed in with Google</p>
            </div>
            <SignOutButton />
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({
  id,
  title,
  hint,
  children,
}: {
  id?: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="font-writing text-2xl tracking-tight text-ink">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

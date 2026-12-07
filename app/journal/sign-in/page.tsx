import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/app/journal/_components/google-sign-in-button";
import { JournalMark } from "@/app/journal/_components/icons";
import { getCurrentUser } from "@/app/journal/_lib/session";

export const metadata: Metadata = { title: "Sign in" };

function errorMessage(code: string | undefined): string | null {
  if (!code) return null;
  const c = code.toLowerCase();
  if (c.includes("invite") || c.includes("forbidden") || c.includes("unable_to_create")) {
    return "This journal is private. This Google account isn’t on the list.";
  }
  return "Sign-in didn’t go through. Please try again.";
}

export default async function SignInPage({ searchParams }: PageProps<"/journal/sign-in">) {
  if (await getCurrentUser()) redirect("/journal/entries");
  const { error } = await searchParams;
  const message = errorMessage(typeof error === "string" ? error : undefined);

  return (
    <main className="min-h-full flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-line bg-paper px-8 py-10 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]">
          <div className="flex items-center gap-3 text-accent">
            <JournalMark className="h-8 w-8" />
          </div>
          <h1 className="mt-6 font-writing text-4xl tracking-tight text-ink">Journal</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            A quiet place to write. Your entries are private, saved as you type, and yours to
            export anytime.
          </p>

          <div className="mt-8">
            <GoogleSignInButton />
          </div>

          {message && (
            <p role="alert" className="mt-4 text-sm text-accent">
              {message}
            </p>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          Signing in creates your journal on first visit.
        </p>
      </div>
    </main>
  );
}

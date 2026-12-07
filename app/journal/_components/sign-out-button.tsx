"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/app/journal/_lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        router.replace("/journal/sign-in");
        router.refresh();
      }}
      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm font-medium text-ink transition hover:border-muted disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

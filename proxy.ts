import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { JOURNAL_COOKIE_PREFIX } from "@/app/journal/_lib/auth-config";

// Journal: optimistic gate only — bounce visitors without a session cookie to sign-in.
// The authoritative check is `requireUser()` on the server for every page and action.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request, { cookiePrefix: JOURNAL_COOKIE_PREFIX })) {
    return NextResponse.redirect(new URL("/journal/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/journal/entries/:path*", "/journal/settings/:path*"],
};

import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { JOURNAL_AUTH_BASE_PATH, JOURNAL_COOKIE_PREFIX } from "./auth-config";
import { db } from "./db";
import * as schema from "./db/schema";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/**
 * Who may use the journal. Fail-closed: unset or empty lets nobody in.
 * `ALLOWED_EMAILS=*` opens it to any Google account.
 */
function isAllowed(email: string): boolean {
  const list = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes("*") || list.includes(email.toLowerCase());
}

/**
 * Public origin that Google redirects back to, from Vercel's system variables:
 * the production domain, or the branch's stable URL on previews. Locally it is
 * left undefined and Better Auth takes it from the request (http://localhost:3000).
 */
function publicOrigin(): string | undefined {
  if (process.env.VERCEL_ENV === "production") return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_ENV === "preview") return `https://${process.env.VERCEL_BRANCH_URL}`;
  return undefined;
}

function notInvited(): never {
  throw new APIError("FORBIDDEN", { message: "not_invited" });
}

function createAuth() {
  return betterAuth({
    appName: "Journal",
    baseURL: publicOrigin(),
    basePath: JOURNAL_AUTH_BASE_PATH,
    secret: required("BETTER_AUTH_SECRET"),
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    socialProviders: {
      google: {
        clientId: required("GOOGLE_CLIENT_ID"),
        clientSecret: required("GOOGLE_CLIENT_SECRET"),
        prompt: "select_account",
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh daily while in use
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    databaseHooks: {
      // Block account creation for anyone not on the list…
      user: {
        create: {
          before: async (newUser) => {
            if (!isAllowed(newUser.email)) notInvited();
          },
        },
      },
      // …and every new sign-in, so removing an email locks that account out.
      session: {
        create: {
          before: async (newSession) => {
            const [owner] = await db()
              .select({ email: schema.user.email })
              .from(schema.user)
              .where(eq(schema.user.id, newSession.userId))
              .limit(1);
            if (!owner || !isAllowed(owner.email)) notInvited();
          },
        },
      },
    },
    advanced: { cookiePrefix: JOURNAL_COOKIE_PREFIX },
    onAPIError: { errorURL: "/journal/sign-in" },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Lazily built so the rest of the portfolio builds and runs without journal env vars. */
export function auth() {
  instance ??= createAuth();
  return instance;
}

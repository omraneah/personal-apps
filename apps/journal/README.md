# Journal

Private, themeable journal at **portfolio.boringsystems.app/journal**. Google sign-in, autosave, Markdown storage, full export. Lives in the portfolio's Next.js app and deploys with it.

- **Stack:** Better Auth (Google) · Drizzle ORM · Postgres (Neon via Vercel Marketplace) · Tiptap editor.
- **Features:** entries grouped by month, search (title + body), editable entry date, 7 themes (4 dark, 3 light), 4 writing fonts, focus mode (`⌘ .`), mobile layout.
- **Access:** only emails in `ALLOWED_EMAILS` can sign up or sign in. Empty or unset = nobody.

## Where the code is

| Path | Holds |
|---|---|
| `app/journal/` | pages, layout, server actions, `journal.css` (themes) |
| `app/journal/_components/` | client UI (sidebar, editor, autosave, settings) |
| `app/journal/_lib/` | auth, session, data access, DB client + schema |
| `app/api/journal/` | auth handler, search, export |
| `drizzle/` | SQL migrations (applied by `npm run build`) |
| `proxy.ts` | redirects signed-out visitors away from journal pages |

## Production setup (one-time, on the existing portfolio Vercel project)

1. **Database:** Vercel project → **Storage → Create Database → Neon** → region **Frankfurt** → connect to all environments. This injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
2. **Google OAuth client:** [Google Cloud Console](https://console.cloud.google.com) → **Google Auth Platform** → Branding (name "Journal", support email) → Audience: External, publish → **Clients → Web application**:
   - JavaScript origins: `https://portfolio.boringsystems.app`, `http://localhost:3000`
   - Redirect URIs: `https://portfolio.boringsystems.app/api/journal/auth/callback/google`, `http://localhost:3000/api/journal/auth/callback/google`
3. **Environment variables** (Settings → Environment Variables):

| Name | Value |
|---|---|
| `BETTER_AUTH_SECRET` | output of `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `https://portfolio.boringsystems.app` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from step 2 |
| `ALLOWED_EMAILS` | `omrane.ah@gmail.com` |

4. **Redeploy.** The build applies migrations, then builds.

## Getting your data out

- **In the app:** Settings → *Download .zip* (one Markdown file per entry + JSON).
- **Whole database:** `pg_dump "$DATABASE_URL_UNPOOLED" > journal.sql` — standard Postgres, restorable anywhere.

## Local development

Add the variables above to the root `.env.local` (`DATABASE_URL` can be any Postgres; `BETTER_AUTH_URL=http://localhost:3000`), then:

```bash
npm run db:migrate   # npm scripts don't read .env.local: export DATABASE_URL first
npm run dev          # http://localhost:3000/journal
```

Without these variables the other apps run normally; only `/journal` errors.

## Rules for changes

- **Every query is owner-scoped.** Data access lives in `_lib/entries.ts`; each function takes `userId` from `requireUser()`, never from client input.
- **`requireUser()` is the auth boundary.** `proxy.ts` is an optimistic redirect only.
- **Bodies are Markdown.** Don't add editor features with no Markdown form.
- **Schema changes:** edit `_lib/db/schema.ts` → `npm run db:generate` → commit the SQL in `drizzle/`.
- **Auth tables** (`user`, `session`, `account`, `verification`) must match Better Auth's core schema.
- **Theme colors** live only in `journal.css`; `_lib/themes.ts` lists the ids.

## Known limits

- Preview deployments can't sign in (Google only accepts registered redirect URIs).
- No entry locking or reminders.

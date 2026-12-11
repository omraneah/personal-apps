# Journal

Private, themeable journal at **portfolio.boringsystems.app/journal**. Google sign-in, autosave, Markdown storage, full export. Lives in the portfolio's Next.js app and deploys with it.

- **Stack:** Better Auth (Google) · Drizzle ORM · Postgres (Neon via Vercel Marketplace) · Tiptap editor.
- **Features:** multiple journals (a default one, plus any you create: "Happiness", "Courage"…; each entry belongs to exactly one, and can be moved), entries grouped by month, search (title + body), editable entry date, 7 themes (4 dark, 3 light), 4 writing fonts, collapsible, resizable sidebar (`⌘ .`), mobile layout.
- **Access:** only emails in `ALLOWED_EMAILS` can sign up or sign in. Empty or unset = nobody.

## Where the code is

| Path | Holds |
|---|---|
| `app/journal/` | pages, layout, server actions, `journal.css` (themes) |
| `app/journal/_components/` | client UI (sidebar, editor, autosave, settings) |
| `app/journal/_lib/` | auth, session, data access, DB client + schema |
| `app/api/auth/` | auth handler (shared Google client, callback `/api/auth/callback/google`) |
| `app/api/journal/` | search, export |
| `drizzle/` | SQL migrations (applied by `npm run build`) |
| `proxy.ts` | redirects signed-out visitors away from journal pages |

## Vercel setup (portfolio project)

Two free Neon databases (Frankfurt), so real entries never reach a preview and a PR's migrations never touch production.

| Vercel environment | Deploys | Database | Sign-in origin (from Vercel system variables) |
|---|---|---|---|
| Production | `main` | `journal-prod` | `https://portfolio.boringsystems.app` (`VERCEL_PROJECT_PRODUCTION_URL`) |
| Preview | every other branch | `journal-preview` | the branch's stable URL (`VERCEL_BRANCH_URL`) |

- `DATABASE_URL` / `DATABASE_URL_UNPOOLED`: injected by the Neon integration.
- `BETTER_AUTH_SECRET`: a different value per environment.
- `ALLOWED_EMAILS`: `omrane.ah@gmail.com`, all environments.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: the shared Google client, all environments.

**Google OAuth client:** one client for all personal apps, created in [Google Cloud Console](https://console.cloud.google.com) → **Google Auth Platform → Clients → Web application**. Each origin is registered as a JavaScript origin, plus `<origin>/api/auth/callback/google` as a redirect URI:

- `https://portfolio.boringsystems.app`
- `https://personal-apps-git-<branch>-omraneah-gmailcoms-projects.vercel.app`: a branch's stable preview URL, one per branch you sign in on

Test previews on the branch URL, not the per-deployment URL: Google only returns to registered origins.

Each build applies pending migrations to its environment's database, then builds.

## Getting your data out

- **In the app:** Settings → *Download .zip* (one folder per journal, one Markdown file per entry + JSON).
- **Whole database:** `pg_dump "$DATABASE_URL_UNPOOLED" > journal.sql` — standard Postgres, restorable anywhere.

## Local development

Add the variables above to the root `.env.local` (`DATABASE_URL` can be any Postgres), then:

```bash
npm run db:migrate   # npm scripts don't read .env.local: export DATABASE_URL first
npm run dev          # http://localhost:3000/journal
```

Without these variables the other apps run normally; only `/journal` errors.

## Rules for changes

- **Journal work goes on the branch `omraneah/journal`.** Its stable preview URL, `https://personal-apps-git-omraneah-journal-omraneah-gmailcoms-projects.vercel.app`, is the one registered with the Google client, so it's the only preview where Google sign-in works. Any other branch name gives a different URL that Google rejects. Vercel builds the URL from the branch name with `/` turned into `-`.

- **Journals:** every user has exactly one default journal (`is_default`, enforced by a partial unique index), created on first use by `listJournals()`. It can be renamed but not deleted; deleting another journal moves its entries to the default. The sidebar shows the open entry's journal, else the saved choice (`preference.active_journal_id`).
- **Every query is owner-scoped.** Data access lives in `_lib/entries.ts`; each function takes `userId` from `requireUser()`, never from client input.
- **`requireUser()` is the auth boundary.** `proxy.ts` is an optimistic redirect only.
- **Bodies are Markdown.** Don't add editor features with no Markdown form.
- **Schema changes:** edit `_lib/db/schema.ts` → `npm run db:generate` → commit the SQL in `drizzle/`.
- **Auth tables** (`user`, `session`, `account`, `verification`) must match Better Auth's core schema.
- **Theme colors** live only in `journal.css`; `_lib/themes.ts` lists the ids.

## Known limits

- A preview can sign in only on its branch's stable URL, and only after that URL is registered with the Google client (see above).
- No entry locking or reminders.

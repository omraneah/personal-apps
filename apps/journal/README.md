# Journal

Private, themeable journal at **journal.boringsystems.app**. Google sign-in, autosave, Markdown storage, full export.

- **Stack:** Next.js 16 · React 19 · Tailwind 4 · Better Auth (Google) · Drizzle ORM · Postgres (Neon via Vercel Marketplace) · Tiptap editor.
- **Data:** one row per entry, body stored as Markdown. Settings → *Download .zip* exports every entry as a Markdown file plus a JSON copy.
- **Features:** entries grouped by month, search (title + body), editable entry date, 7 themes (4 dark, 3 light), 4 writing fonts, focus mode (`⌘ .`), mobile layout, installable (web manifest).

## Production setup (one-time)

### 1. Vercel project
1. Vercel → **Add New → Project** → import `personal-apps`.
2. **Root Directory:** `apps/journal`. Framework preset: Next.js. Leave build command default.

### 2. Database — Neon Postgres
1. In the new project → **Storage → Create Database → Neon** → region **Frankfurt (eu-central-1)** → connect to all environments.
2. This injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. Migrations run automatically on every build.

### 3. Google OAuth client
1. [Google Cloud Console](https://console.cloud.google.com) → new project → **Google Auth Platform**.
2. **Branding:** app name "Journal", support email. **Audience:** External → *Publish app* (basic scopes need no review).
3. **Clients → Create client → Web application:**
   - Authorized JavaScript origins: `https://journal.boringsystems.app`, `http://localhost:3001`
   - Authorized redirect URIs: `https://journal.boringsystems.app/api/auth/callback/google`, `http://localhost:3001/api/auth/callback/google`

### 4. Environment variables (Vercel → Settings → Environment Variables)

| Name | Value |
|---|---|
| `BETTER_AUTH_SECRET` | output of `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `https://journal.boringsystems.app` (Production) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from step 3 |
| `ALLOWED_EMAILS` | optional, comma-separated; empty = any Google account can sign up |

### 5. Domain
Project → **Settings → Domains** → add `journal.boringsystems.app`. If DNS isn't on Vercel, add a `CNAME journal → cname.vercel-dns.com`.

## Getting your data out

- **In the app:** Settings → *Download .zip*.
- **Whole database:** `pg_dump "$DATABASE_URL_UNPOOLED" > journal.sql` (standard Postgres, restorable anywhere).
- **Neon console:** branches, point-in-time restore, SQL editor.

## Local development

```bash
cp .env.example .env.local        # fill in values; DATABASE_URL can be any Postgres
npm install
npm run db:migrate
npm run dev                       # http://localhost:3001
```

`vercel env pull .env.local` fetches the real values once the project is linked.

| Script | Does |
|---|---|
| `npm run build` | apply migrations, then `next build` |
| `npm run db:generate` | write a migration from `lib/db/schema.ts` changes |
| `npm run db:studio` | browse the database |

## Known limits

- Preview deployments can't sign in (Google only accepts the registered redirect URIs).
- No import yet; no entry locking or reminders.

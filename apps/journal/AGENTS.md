<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Journal app

Standalone Next.js app inside `personal-apps`, deployed as its own Vercel project (Root Directory `apps/journal`) at `journal.boringsystems.app`. Setup and operations: `README.md`.

## Invariants

- **Every query is owner-scoped.** Data access lives in `lib/entries.ts`; each function takes `userId` and filters on it. Callers get `userId` from `requireUser()` (`lib/session.ts`), never from client input.
- **`requireUser()` is the auth boundary.** `proxy.ts` only does an optimistic cookie redirect. Pages, server actions and route handlers each check the session themselves.
- **Entry bodies are Markdown.** The editor (Tiptap + `@tiptap/markdown`) reads and writes Markdown so stored content stays portable. Don't add editor features with no Markdown form.
- **Schema changes go through Drizzle migrations.** Edit `lib/db/schema.ts`, run `npm run db:generate`, commit the SQL in `drizzle/`. `npm run build` applies pending migrations before `next build`.
- **Auth tables belong to Better Auth.** `user`, `session`, `account`, `verification` must match Better Auth's core schema; app data goes in app tables.
- **Theme colors live only in `app/globals.css`.** `lib/themes.ts` lists ids; add a theme in both.

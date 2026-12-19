# Meeting Action Tracker

Turn meeting notes into structured, trackable tasks with owners, deadlines and status.

> Work in progress. Live URL, screenshots, architecture and decisions are added before submission (see `AGENTS.md` §12).

## Run locally

```bash
pnpm install
cp .env.example .env.local   # fill in Groq + Supabase values
pnpm dev
```

Run `supabase/schema.sql` once in the Supabase SQL editor.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test` | Unit tests (Vitest) |

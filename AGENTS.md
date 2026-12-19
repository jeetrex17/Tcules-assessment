# AGENTS.md: Meeting Action Tracker

Instructions for AI coding agents working in this repo. Read this file fully before writing code.

## 1. What we are building

Teams lose action items, owners and deadlines after meetings. This app turns pasted meeting notes into structured tasks that can be tracked.

**Core workflow (must work very well):**

1. **Paste** meeting notes, with an optional meeting title and date.
2. **Extract** tasks, owners, deadlines and key decisions with an LLM.
3. **Review** the extracted items, then accept or discard them before they go on the board.
4. **Manage** tasks on a board with three columns: **To Do**, **In Progress** and **Completed**. Every field can be edited.
5. **Track** progress: overdue items, filters by owner or meeting, and progress per meeting.

**Time budget:** 3 hours in total, including deploying. **Priority order:** a working core workflow first, then UI/UX polish, then extra features. Unit tests are kept to a minimum (see §9).

### Non-goals (do NOT build)

- Auth or user accounts. The app is a single shared workspace, and auth is listed as future work.
- Joining meetings live, recording audio or transcription.
- Email or Slack reminders and cron jobs.
- Real-time collaboration or multi-tenancy.

These belong in the README's "Future work" section, so the system design story stays complete.

## 2. Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js (latest, App Router) + TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives) |
| Icons | lucide-react |
| Toasts | sonner (via shadcn) |
| Drag and drop | @dnd-kit/core + @dnd-kit/sortable |
| Animation | framer-motion (light use: layout transitions and card enter/exit) |
| LLM | Groq through the Vercel AI SDK (`ai` + `@ai-sdk/groq`) |
| Validation | zod (one schema shared by the LLM output, the API and the DB layer) |
| Dates | date-fns |
| Persistence | Supabase Postgres, accessed **only from the server** (route handlers / server actions) |
| Deploy | Vercel, connected to the GitHub repo |
| Package manager | pnpm |

Do not add other dependencies without a clear reason. Prefer shadcn components over custom ones.

## 3. Environment and secrets

```
GROQ_API_KEY=            # required
GROQ_MODEL=moonshotai/kimi-k2-instruct-0905   # must support structured outputs
SUPABASE_URL=            # required
SUPABASE_SERVICE_ROLE_KEY=  # server-only, never import in client components
```

- Keys go in `.env.local` locally and in Vercel project env vars in production. **Never** hard-code a key, log one or commit one. Never paste one into the agent chat: the conversation history is submitted.
- Commit a `.env.example` that contains the variable names only.
- `.gitignore` must include `.env*` (except `.env.example`).
- Any module that reads `SUPABASE_SERVICE_ROLE_KEY` or `GROQ_API_KEY` starts with `import "server-only"`.

## 4. Data model

```sql
create table meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date date not null default current_date,
  raw_notes text not null,
  summary text,
  created_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meetings(id) on delete cascade,
  title text not null,
  description text,
  owner text,                     -- null = unassigned
  deadline date,                  -- null = no deadline
  deadline_text text,             -- original phrase, e.g. "by next Friday"
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  source_quote text,              -- exact sentence(s) the task came from
  position double precision not null default 0,  -- order within a column
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table decisions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meetings(id) on delete cascade,
  text text not null,
  source_quote text
);
```

Keep this SQL in `supabase/schema.sql`. Mirror it in `lib/types.ts`, using zod schemas as the single source of truth.

## 5. LLM extraction contract

Code lives in `lib/extract.ts`, behind `POST /api/extract`.

- Call `generateText` with `output: Output.object({ schema })` and `groq(process.env.GROQ_MODEL)`, then read `result.output`.
- Groq uses strict JSON schema by default, so **every field must be present**. Use `.nullable()` for missing values, not `.optional()`.
- Inputs are `notes`, `meetingDate` (ISO) and `title`. Pass `meetingDate` to the model so relative dates like "next Friday" resolve correctly.

```ts
const ExtractedTask = z.object({
  title: z.string(),              // imperative, ≤ 80 chars: "Send revised pricing deck to client"
  description: z.string().nullable(),
  owner: z.string().nullable(),   // a person's name exactly as written; null if not stated
  deadline: z.string().nullable(),       // ISO yyyy-mm-dd, resolved against meetingDate
  deadline_text: z.string().nullable(),  // original phrase
  priority: z.enum(["low", "medium", "high"]),
  source_quote: z.string(),       // verbatim span from the notes
});
const ExtractionResult = z.object({
  summary: z.string(),            // 1–2 sentences
  suggested_title: z.string(),
  tasks: z.array(ExtractedTask),
  decisions: z.array(z.object({ text: z.string(), source_quote: z.string() })),
});
```

**Prompt rules (put these in the system prompt):**

- Never invent an owner or a deadline. If one isn't stated, return `null`.
- "We", "team" or "someone" is not an owner: return `null`.
- Merge duplicate tasks, and split compound tasks with different owners into separate tasks.
- A decision is something that was agreed. It is not a task.
- `source_quote` must be copied verbatim from the notes.

**After the model responds**, in code and not trusted to the model:

- Re-validate the response with zod.
- Drop a deadline that doesn't parse as a date, but keep its `deadline_text`.
- Trim and title-case owner names, so "priya" and "Priya" become one owner.
- If a `source_quote` doesn't appear in the notes (fuzzy match, case-insensitive), keep the task but set the quote to null.

**Robustness:**

- Notes must be 20–20,000 characters. Return 400 with a friendly message otherwise.
- Timeout after 30 seconds. On a Groq error, return 502 with `{ error: "..." }`. The UI shows a retry button and keeps the user's text.
- Don't log the content of notes on the server.

## 6. UI/UX specification (the main focus)

The UI should look like a polished, modern SaaS tool in the style of Linear or Height: calm, dense but readable, and fast.

### 6.1 Layout

- **Top bar:** app name/logo, a "New meeting" primary button (shortcut `N`), a search box (shortcut `/`), and a theme toggle.
- **Left sidebar (collapsible):** "All tasks", then a list of meetings (title, date, and a progress ring showing done/total). On mobile it becomes a sheet.
- **Main area:** the board, with a toolbar of filter chips (owner, priority, "Overdue", "Unassigned") and a "Group by owner" toggle.
- **Meeting view** (`/meetings/[id]`): summary, a **Decisions** card, tasks from that meeting, and the original notes in a collapsible panel.

### 6.2 New meeting → extraction flow

1. A dialog or full page with a title field (optional; the model suggests one), a date picker (defaults to today) and a large notes textarea with a live character count.
2. A **"Try sample notes"** button that fills in realistic demo notes (`lib/sample-notes.ts`), so evaluators can test right away.
3. The **Extract** button (`⌘/Ctrl + Enter`). While it runs, show a skeleton of task cards and a rotating status line: "Reading notes…", "Finding action items…", "Assigning owners…". The button is disabled, but the user can still cancel.
4. **Review screen** (the key moment of the UX):
   - Notes on the left, extracted tasks on the right.
   - Hovering or focusing a task card **highlights its `source_quote`** in the notes. This shows the evidence and builds trust.
   - Every field can be edited inline before saving. Each card has a checkbox, and all are checked by default.
   - Missing owners and deadlines show amber "Unassigned" and "No deadline" chips, so gaps are obvious.
   - Decisions are listed separately.
   - Footer buttons: "Add N tasks to board" (primary) and "Discard".
5. After saving, go to the meeting view and show the toast "Added 6 tasks from *Sprint Planning*".

### 6.3 Board

- Three columns with counts in their headers. Completed cards are muted and the title is struck through.
- **Task card:** title, owner avatar (initials, with a color derived from the name), a deadline chip, a priority dot and a meeting tag.
  - The deadline chip turns red with "Overdue · 2d" when the deadline has passed and the task isn't done, and amber when it's due within 2 days.
- **Changing status:** drag between columns (dnd-kit) **and** use a status dropdown on the card. The dropdown is the accessible fallback.
- Click a card to open a **side sheet editor**: title, description, owner (combobox listing existing owners, with free text allowed), deadline (date picker plus quick picks: Today, Tomorrow, Next week), status, priority, source quote (read-only), and a link to the meeting.
- Updates are **optimistic**. If the server call fails, roll back and show an error toast.
- **Delete** shows a toast with an **Undo** button (5 seconds). Don't use a confirm dialog.
- An "Add task" button at the bottom of each column creates a task manually.

### 6.4 States (every screen needs all of these)

- **Empty:** a friendly illustration or icon, one line of copy and a call to action: "No meetings yet. Paste your first notes →" plus "Try sample notes".
- **Loading:** skeletons, never a blank screen or a lone spinner.
- **Error:** an inline message with a retry button. Never lose user input.
- **Extraction finds zero tasks:** "No action items found." Offer to add one manually.

### 6.5 Visual and interaction quality

- Light and dark mode (`next-themes`), following the system setting by default.
- Consistent spacing on a 4/8px scale. Use rounded-xl cards, subtle borders and soft shadows only on hover.
- Typography uses Inter or Geist. Keep heading sizes consistent, use `tabular-nums` for counts and dates, and show dates as "Fri, 26 Dec".
- Micro-interactions: card hover lift, smooth layout animation when moving cards, and a progress ring animating to its new value. Respect `prefers-reduced-motion`.
- Keyboard: `N` new meeting, `/` search, `Esc` closes dialogs, `⌘/Ctrl+Enter` extracts. Show a shortcuts hint with `?`.
- Accessibility: all interactive elements reachable by keyboard, visible focus rings, labels on icon buttons, WCAG AA contrast, and status never shown by color alone (always with text or an icon).
- Responsive: on screens under 768px the board columns become tabs, and the sidebar becomes a sheet.

## 7. Project structure

```
app/
  layout.tsx, page.tsx                 # board (all tasks)
  meetings/[id]/page.tsx               # meeting view
  new/page.tsx                         # paste → extract → review
  api/extract/route.ts
  api/tasks/route.ts, api/tasks/[id]/route.ts
  api/meetings/route.ts
components/
  ui/                                  # shadcn generated, don't hand-edit
  board/  (Board, Column, TaskCard, TaskSheet, FilterBar)
  extract/ (NotesInput, ReviewPanel, HighlightedNotes, ExtractingSkeleton)
  meetings/ (MeetingSidebar, DecisionsCard, ProgressRing)
  common/ (EmptyState, OwnerAvatar, DeadlineChip, ThemeToggle)
lib/
  types.ts        # zod schemas + TS types
  extract.ts      # Groq call (server-only)
  postprocess.ts  # pure post-processing of LLM output (unit-tested)
  db.ts           # Supabase server client + repository functions (server-only)
  dates.ts        # overdue/due-soon helpers
  sample-notes.ts
supabase/schema.sql
```

Keep all data access in `lib/db.ts` behind repository functions (`listTasks`, `updateTask`, `createMeetingWithTasks`, and so on), so the storage layer can be swapped later.

## 8. Build plan (3 hours)

| Time | Phase | Done when |
|---|---|---|
| 0:00–0:20 | Scaffold: Next.js, Tailwind, shadcn, theme, Supabase schema, env, first Vercel deploy | Empty app is live at a public URL |
| 0:20–0:50 | Extraction: `lib/extract.ts`, `/api/extract`, post-processing, sample notes | Sample notes return correct JSON |
| 0:50–1:30 | Paste → review → save flow, with source-quote highlighting | Tasks persist to the DB |
| 1:30–2:10 | Board: columns, cards, side sheet editor, status dropdown, drag and drop, optimistic updates | Full CRUD on tasks |
| 2:10–2:35 | Meetings sidebar, meeting view, decisions, filters, overdue logic | Can navigate and filter |
| 2:35–2:50 | Polish pass: empty, loading and error states, dark mode, mobile, keyboard shortcuts | UX checklist (§10) passes |
| 2:50–3:00 | Final deploy, README, smoke test on production, submit | Submission checklist done |

**Deploy early and often.** Push after each phase, and check the Vercel preview. If time runs short, cut in this order: drag and drop (the dropdown is enough), group by owner, search, then the progress ring.

## 9. Testing (kept minimal)

- **Unit tests (Vitest), only for pure logic:** post-processing in `lib/extract.ts` (owner normalization, invalid-deadline handling, quote verification) and overdue/due-soon in `lib/dates.ts`. Aim for about 8–10 tests in total. Don't call the LLM in tests.
- **No component tests and no E2E tests.** Instead, run the manual smoke checklist below on the production URL before submitting:
  1. Sample notes → extract → review → save. Tasks appear with the right owners and deadlines.
  2. Notes without owners give "Unassigned" (nothing invented).
  3. Edit every field, then refresh. Changes persist.
  4. Move a card across all 3 statuses with both drag and the dropdown.
  5. Delete, then undo.
  6. Garbage or very short input gives a friendly error, and the text is kept.
  7. Dark mode and mobile width look right.
- `pnpm lint` and `pnpm tsc --noEmit` must pass before every push.

## 10. UX checklist (verify before submitting)

- [ ] A first-time visitor understands what to do within 5 seconds (empty state plus sample notes).
- [ ] Getting from paste to tasks on the board takes 3 clicks or fewer.
- [ ] Every async action has a loading state, and every failure has a recovery path.
- [ ] Missing owners and deadlines are visually flagged, never hidden.
- [ ] Overdue tasks stand out.
- [ ] Nothing jumps or flashes on load. Skeletons match the final layout.
- [ ] Works with the keyboard only, in dark mode and at 375px width.

## 11. Conventions for agents

- TypeScript strict, with no `any`. Use server components by default and add `"use client"` only where interactivity needs it.
- Validate every API input with zod. Return a consistent `{ data } | { error }` shape.
- Keep components small, around 150 lines or less. Extract repeated UI into `components/common`.
- Use conventional commits (`feat:`, `fix:`, `chore:`) and commit after each working phase.
- Don't create extra planning or status Markdown files. The only docs are this file and `README.md`.
- If a requirement here is ambiguous, pick the simpler option that keeps the core workflow working, and note it in the README's "Decisions" section.

## 12. README must include

- The live URL and a screenshot or GIF.
- What it does, and the 3-step workflow.
- Architecture: a short diagram of Notes → `/api/extract` (Groq, structured output) → review → Postgres → board, with the reasoning behind each choice.
- Key decisions: human review before saving, nullable fields instead of guessing, source quotes as evidence, server-only keys.
- Future work, taken from the system design canvas: auth and teams, a meeting bot with transcription, email/Slack reminders via cron, linking recurring meetings, read replicas for scale.
- How to run locally (`.env.example`, `pnpm dev`).

## 13. Submission checklist

- [ ] Functional app on a public Vercel URL
- [ ] Public GitHub repository (or shared with the evaluators)
- [ ] Both pages of the system design canvas (photos in `docs/` or linked)
- [ ] Full AI agent conversation history exported, **with every key and secret removed**

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

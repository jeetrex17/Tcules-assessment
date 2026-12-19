"use client";

import {
  CalendarIcon,
  ClipboardListIcon,
  FileTextIcon,
  KanbanSquareIcon,
  Loader2Icon,
  MessagesSquareIcon,
  MicIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Kbd } from "@/components/common/page";
import { START_RECORDING_EVENT } from "@/components/recorder/meeting-recorder";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SAMPLE_NOTES, SAMPLE_TRANSCRIPT } from "@/lib/sample-notes";
import { parseTranscript, transcriptSpeakers } from "@/lib/transcript";
import { NOTES_MAX } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "transcript" | "notes";

type Props = {
  title: string;
  setTitle: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  loading: boolean;
  error: string | null;
  statusLine: string;
  onExtract: () => void;
  onCancel: () => void;
};

function ModeCard({
  icon: Icon,
  title,
  body,
  active,
  onClick,
  accent,
}: {
  icon: typeof MicIcon;
  title: string;
  body: string;
  active?: boolean;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "group flex items-start gap-3 rounded-xl border bg-card p-3 text-left outline-none transition-all hover:-translate-y-px hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "border-primary/50 bg-primary/[0.06] ring-1 ring-primary/30",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg border bg-background",
          accent && "border-danger/30 bg-danger-soft text-danger",
          active && !accent && "border-primary/30 bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold">{title}</span>
        <span className="block text-xs leading-snug text-muted-foreground">{body}</span>
      </span>
    </button>
  );
}

function Step({ n, icon: Icon, title, children }: { n: number; icon: typeof MicIcon; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full border bg-background text-xs font-semibold tabular-nums">{n}</span>
      <div>
        <p className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Icon className="size-3.5 text-muted-foreground" aria-hidden /> {title}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

/** Step 1 of the flow: capture the meeting (record live, paste transcript or paste notes). */
export function CapturePanel(p: Props) {
  const [mode, setMode] = useState<Mode>("transcript");
  const parsed = parseTranscript(p.notes);
  const speakers = parsed ? transcriptSpeakers(parsed) : [];
  const tooShort = p.notes.trim().length < 20;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          <ModeCard
            icon={MicIcon}
            accent
            title="Record live"
            body="Meet or Zoom tab + mic, live transcript."
            onClick={() => window.dispatchEvent(new Event(START_RECORDING_EVENT))}
          />
          <ModeCard
            icon={MessagesSquareIcon}
            title="Paste transcript"
            body="Speaker lines, timestamps optional."
            active={mode === "transcript"}
            onClick={() => setMode("transcript")}
          />
          <ModeCard
            icon={FileTextIcon}
            title="Paste notes"
            body="Bullets, minutes, any recap."
            active={mode === "notes"}
            onClick={() => setMode("notes")}
          />
        </div>

        <div className="overflow-hidden rounded-2xl border bg-card shadow-xs focus-within:border-primary/40 focus-within:ring-3 focus-within:ring-primary/15">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <input
              value={p.title}
              onChange={(e) => p.setTitle(e.target.value)}
              placeholder="Untitled meeting (AI will name it)"
              aria-label="Meeting title"
              className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground"
            />
            <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2 text-xs text-muted-foreground focus-within:ring-3 focus-within:ring-ring/50">
              <CalendarIcon className="size-3.5" aria-hidden />
              <span className="sr-only">Meeting date</span>
              <input
                type="date"
                value={p.date}
                onChange={(e) => p.setDate(e.target.value)}
                className="bg-transparent text-foreground tabular-nums outline-none [color-scheme:light] dark:[color-scheme:dark]"
              />
            </label>
          </div>

          <textarea
            value={p.notes}
            onChange={(e) => p.setNotes(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !p.loading && !tooShort) p.onExtract();
            }}
            maxLength={NOTES_MAX}
            aria-label="Meeting notes or transcript"
            placeholder={
              mode === "transcript"
                ? "[00:01:12] Priya: I'll send the revised deck by Friday.\n[00:01:30] Arjun: I can set up the feature flag tomorrow.\n\nPaste a transcript from Meet, Zoom, Otter, Wispr…"
                : "Sprint planning\n- Arjun to set up the feature flag by Wednesday\n- Someone should check analytics\n- Decided: drop PayPal this sprint\n\nPaste your meeting notes…"
            }
            className={cn(
              "scrollbar-thin block min-h-[340px] w-full resize-y bg-transparent px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/70",
              (mode === "transcript" || parsed) && "font-mono text-[13px]",
            )}
          />

          <div className="flex flex-wrap items-center gap-2 border-t bg-surface/60 px-3 py-2.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => p.setNotes(mode === "transcript" ? SAMPLE_TRANSCRIPT : SAMPLE_NOTES)}
            >
              <SparklesIcon data-icon="inline-start" /> Try a sample {mode}
            </Button>
            {parsed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-done/10 px-2 py-0.5 text-[11px] font-medium text-status-done">
                <MessagesSquareIcon className="size-3" aria-hidden /> Transcript · {speakers.length} speakers
              </span>
            ) : p.notes.trim() ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                <FileTextIcon className="size-3" aria-hidden /> Free-form notes
              </span>
            ) : null}
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {p.notes.length.toLocaleString()} / {NOTES_MAX.toLocaleString()}
            </span>
            <div className="ml-auto flex items-center gap-2">
              {p.loading && (
                <Button variant="ghost" size="sm" onClick={p.onCancel}>
                  Cancel
                </Button>
              )}
              <Button onClick={p.onExtract} disabled={p.loading || tooShort}>
                {p.loading ? <Loader2Icon className="animate-spin" data-icon="inline-start" /> : <SparklesIcon data-icon="inline-start" />}
                {p.loading ? "Extracting…" : "Extract tasks"}
                {!p.loading && <Kbd className="ml-1 border-white/20 bg-white/15 text-primary-foreground/80">⌘↵</Kbd>}
              </Button>
            </div>
          </div>
        </div>

        {p.error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger">
            {p.error} Your text is kept.
            <Button size="sm" variant="outline" onClick={p.onExtract}>
              Retry
            </Button>
          </div>
        )}

        {p.loading && (
          <div className="space-y-3" aria-busy="true">
            <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
              <SparklesIcon className="size-4 animate-pulse text-primary motion-reduce:animate-none" aria-hidden />
              {p.statusLine}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-2.5 rounded-xl border bg-card p-3">
                  <Skeleton className="h-4" style={{ width: `${75 - i * 8}%` }} />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-20 rounded-md" />
                    <Skeleton className="h-5 w-16 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-4 xl:pt-1">
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">What happens next</h2>
          <ol className="space-y-4">
            <Step n={1} icon={SparklesIcon} title="AI extracts">
              Tasks, owners, deadlines and decisions. Nothing is invented: missing owners stay unassigned.
            </Step>
            <Step n={2} icon={ClipboardListIcon} title="You review">
              Edit or drop anything. Each task links to the exact line it came from.
            </Step>
            <Step n={3} icon={KanbanSquareIcon} title="Track on the board">
              To Do, In Progress, Completed, with overdue items flagged.
            </Step>
          </ol>
        </section>
        <p className="flex gap-2 px-1 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Notes and audio are sent to Groq only to transcribe and extract. They are never logged on our server.
        </p>
      </aside>
    </div>
  );
}

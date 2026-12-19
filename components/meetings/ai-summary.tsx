import { CheckCircle2Icon, FileTextIcon, SparklesIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Visually marks content that an AI model wrote (vs. what people actually said). */
export function AiSummaryCard({
  summary,
  decisions,
  label,
  className,
}: {
  summary: string | null;
  decisions?: { text: string }[];
  label?: string;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-primary/25 bg-primary/[0.06] p-4", className)}>
      <header className="mb-2 flex items-center gap-2">
        <SparklesIcon className="size-4 text-primary" aria-hidden />
        <h2 className="text-sm font-semibold">AI summary</h2>
        {label && (
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">{label}</span>
        )}
      </header>
      <p className="text-sm leading-relaxed">{summary || "No summary."}</p>
      {decisions && decisions.length > 0 && (
        <div className="mt-3 border-t border-primary/15 pt-3">
          <h3 className="mb-1.5 text-xs font-semibold text-muted-foreground">
            Decisions <span className="tabular-nums">{decisions.length}</span>
          </h3>
          <ul className="space-y-1.5 text-sm">
            {decisions.map((d, i) => (
              <li key={i} className="flex gap-2">
                <CheckCircle2Icon className="mt-0.5 size-3.5 shrink-0 text-status-done" aria-hidden />
                {d.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">Written by AI from the transcript. Check it against the original.</p>
    </section>
  );
}

/** Header for raw source material: exactly what was said or written. */
export function TranscriptHeader({ isTranscript, hint }: { isTranscript: boolean; hint?: ReactNode }) {
  return (
    <header className="mb-3 flex flex-wrap items-center gap-2">
      <FileTextIcon className="size-4 text-muted-foreground" aria-hidden />
      <h2 className="text-sm font-semibold">{isTranscript ? "Transcript" : "Original notes"}</h2>
      <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
        Verbatim · not edited by AI
      </span>
      {hint && <span className="w-full text-[11px] text-muted-foreground">{hint}</span>}
    </header>
  );
}

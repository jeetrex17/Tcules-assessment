import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/lib/types";

/** Linear-style status glyphs: empty ring, half ring, filled check. */
export function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  if (status === "done") {
    return (
      <svg viewBox="0 0 16 16" className={cn("size-4 shrink-0 text-status-done", className)} aria-hidden>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M5 8.2 7 10.2 11 6" fill="none" stroke="var(--background)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "in_progress") {
    return (
      <svg viewBox="0 0 16 16" className={cn("size-4 shrink-0 text-status-progress", className)} aria-hidden>
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 4a4 4 0 0 1 0 8z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={cn("size-4 shrink-0 text-status-todo", className)} aria-hidden>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 1.6" />
    </svg>
  );
}

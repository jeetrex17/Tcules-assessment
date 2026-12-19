import { cn } from "@/lib/utils";
import type { Priority } from "@/lib/types";

export const PRIORITY_LABELS: Record<Priority, string> = { high: "High", medium: "Medium", low: "Low" };

/** Signal-bar priority glyph; high priority is the only coloured state. */
export function PriorityIcon({ priority, className }: { priority: Priority; className?: string }) {
  const filled = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("size-4 shrink-0", priority === "high" ? "text-danger" : "text-muted-foreground", className)}
      role="img"
      aria-label={`${PRIORITY_LABELS[priority]} priority`}
    >
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2.5 + i * 4}
          y={10 - i * 3}
          width="2.6"
          height={4 + i * 3}
          rx="0.8"
          fill="currentColor"
          opacity={i < filled ? 1 : 0.25}
        />
      ))}
    </svg>
  );
}

"use client";

import { AlertCircleIcon, CalendarIcon, ClockIcon } from "lucide-react";
import { deadlineLabel, getDeadlineState } from "@/lib/dates";
import type { TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  deadline: string | null;
  status: TaskStatus;
  /** Show a muted "No deadline" chip instead of nothing. */
  showEmpty?: boolean;
  className?: string;
};

export function DeadlineChip({ deadline, status, showEmpty = false, className }: Props) {
  const state = getDeadlineState(deadline, status);
  if (state === "none" && !showEmpty) return null;

  const Icon = state === "overdue" ? AlertCircleIcon : state === "due-soon" ? ClockIcon : CalendarIcon;
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium tabular-nums whitespace-nowrap",
        state === "overdue" && "bg-danger-soft text-danger",
        state === "due-soon" && "bg-warning-soft text-warning",
        (state === "upcoming" || state === "done") && "text-muted-foreground",
        state === "none" && "border border-dashed text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {deadlineLabel(deadline, status)}
    </span>
  );
}

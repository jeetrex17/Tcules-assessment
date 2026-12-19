"use client";

import { CalendarDaysIcon } from "lucide-react";
import { DeadlineChip } from "@/components/common/deadline-chip";
import { PersonAvatar } from "@/components/common/person-avatar";
import { PriorityIcon } from "@/components/common/priority-icon";
import { StatusSelect } from "@/components/tasks/task-fields";
import { byPosition, personStats } from "@/lib/selectors";
import { moveTask } from "@/lib/store";
import { TASK_STATUSES, type Task } from "@/lib/types";
import { openTask } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

const statusRank = (t: Task) => TASK_STATUSES.indexOf(t.status);

/** Tasks grouped by owner: the ownership view. Unassigned is always first. */
export function OwnerList({ tasks, meetingTitles }: { tasks: Task[]; meetingTitles: Record<string, string> }) {
  const owners = [...new Set(tasks.map((t) => t.owner))].sort((a, b) =>
    a === null ? -1 : b === null ? 1 : a.localeCompare(b),
  );

  return (
    <div className="space-y-4">
      {owners.map((owner) => {
        const mine = tasks.filter((t) => t.owner === owner).sort((a, b) => statusRank(a) - statusRank(b) || byPosition(a, b));
        const stats = personStats(tasks, owner);
        return (
          <section key={owner ?? "unassigned"} className="overflow-hidden rounded-xl border bg-card">
            <header
              className={cn(
                "flex items-center gap-2.5 border-b px-3 py-2",
                owner === null ? "bg-warning-soft/60" : "bg-surface",
              )}
            >
              <PersonAvatar name={owner} size="sm" />
              <h2 className="text-[13px] font-semibold">{owner ?? "Unassigned"}</h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {stats.total - stats.done} open · {stats.done} done
              </span>
              {stats.overdue > 0 && (
                <span className="rounded bg-danger-soft px-1.5 text-[11px] font-medium text-danger">
                  {stats.overdue} overdue
                </span>
              )}
              {owner === null && (
                <span className="ml-auto text-xs text-warning">Needs an owner</span>
              )}
            </header>
            <ul className="divide-y">
              {mine.map((t) => (
                <li key={t.id} className="group relative flex items-center gap-2 px-2 py-1.5 hover:bg-accent/50">
                  <span className="relative z-10">
                    <StatusSelect compact value={t.status} onChange={(s) => moveTask(t.id, s)} />
                  </span>
                  <PriorityIcon priority={t.priority} className="size-3.5" />
                  <button
                    type="button"
                    onClick={() => openTask(t.id)}
                    className={cn(
                      "min-w-0 flex-1 truncate text-left text-[13px] outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset",
                      t.status === "done" && "text-muted-foreground line-through",
                    )}
                  >
                    {t.title}
                  </button>
                  {t.meeting_id && meetingTitles[t.meeting_id] && (
                    <span className="hidden max-w-44 items-center gap-1 truncate text-[11px] text-muted-foreground sm:inline-flex">
                      <CalendarDaysIcon className="size-3 shrink-0" aria-hidden />
                      <span className="truncate">{meetingTitles[t.meeting_id]}</span>
                    </span>
                  )}
                  <DeadlineChip deadline={t.deadline} status={t.status} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

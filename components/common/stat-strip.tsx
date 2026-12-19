"use client";

import { AlertCircleIcon, CheckCircle2Icon, CircleDashedIcon, UserRoundXIcon, type LucideIcon } from "lucide-react";
import { workspaceStats } from "@/lib/selectors";
import type { Task } from "@/lib/types";
import { setFilters } from "@/lib/ui-store";
import { UNASSIGNED } from "@/lib/selectors";
import { cn } from "@/lib/utils";

type Tile = {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: "default" | "danger" | "warning" | "success";
  onClick?: () => void;
  hint: string;
};

/** Compact KPI row. Tiles that map to a filter apply it when clicked. */
export function StatStrip({ tasks, showUnassigned = true }: { tasks: Task[]; showUnassigned?: boolean }) {
  const s = workspaceStats(tasks);
  const tiles: Tile[] = [
    { label: "Open", value: s.open, icon: CircleDashedIcon, tone: "default", hint: "To do and in progress" },
    {
      label: "Overdue",
      value: s.overdue,
      icon: AlertCircleIcon,
      tone: s.overdue ? "danger" : "default",
      onClick: () => setFilters({ due: "overdue" }),
      hint: "Show overdue tasks",
    },
    ...(showUnassigned
      ? [
          {
            label: "Unassigned",
            value: s.unassigned,
            icon: UserRoundXIcon,
            tone: s.unassigned ? ("warning" as const) : ("default" as const),
            onClick: () => setFilters({ owners: [UNASSIGNED] }),
            hint: "Show tasks without an owner",
          },
        ]
      : []),
    { label: "Completed", value: s.done, icon: CheckCircle2Icon, tone: "success", hint: "Done" },
  ];

  return (
    <div className={cn("grid grid-cols-2 gap-2", showUnassigned ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
      {tiles.map((t) => {
        const content = (
          <>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <t.icon
                className={cn(
                  "size-3.5",
                  t.tone === "danger" && "text-danger",
                  t.tone === "warning" && "text-warning",
                  t.tone === "success" && "text-status-done",
                )}
                aria-hidden
              />
              {t.label}
            </span>
            <span
              className={cn(
                "text-xl font-semibold tracking-tight tabular-nums",
                t.tone === "danger" && "text-danger",
                t.tone === "warning" && "text-warning",
              )}
            >
              {t.value}
            </span>
          </>
        );
        const cls = "flex flex-col items-start gap-0.5 rounded-xl border bg-card px-3 py-2.5 text-left";
        return t.onClick ? (
          <button
            key={t.label}
            type="button"
            onClick={t.onClick}
            title={t.hint}
            className={cn(cls, "outline-none transition-colors hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50")}
          >
            {content}
          </button>
        ) : (
          <div key={t.label} className={cls} title={t.hint}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

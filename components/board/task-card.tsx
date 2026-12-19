"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDaysIcon, GripVerticalIcon } from "lucide-react";
import { DeadlineChip } from "@/components/common/deadline-chip";
import { PersonAvatar } from "@/components/common/person-avatar";
import { PriorityIcon } from "@/components/common/priority-icon";
import { StatusSelect } from "@/components/tasks/task-fields";
import { moveTask } from "@/lib/store";
import type { Task } from "@/lib/types";
import { openTask } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

type Props = {
  task: Task;
  meetingTitle?: string;
  showMeeting?: boolean;
  overlay?: boolean;
};

export function TaskCardBody({ task, meetingTitle, showMeeting = true }: Omit<Props, "overlay">) {
  const done = task.status === "done";
  return (
    <>
      <div className="flex items-start gap-2">
        <span className="relative z-10">
          <StatusSelect compact value={task.status} onChange={(s) => moveTask(task.id, s)} />
        </span>
        <button
          type="button"
          onClick={() => openTask(task.id)}
          className={cn(
            "min-w-0 flex-1 pt-0.5 text-left text-[13px] leading-snug font-medium outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50",
            done && "text-muted-foreground line-through decoration-muted-foreground/60",
          )}
        >
          {task.title}
        </button>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 pl-8">
        <PriorityIcon priority={task.priority} className="size-3.5" />
        <DeadlineChip deadline={task.deadline} status={task.status} />
        {showMeeting && meetingTitle && (
          <span className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] text-muted-foreground" title={meetingTitle}>
            <CalendarDaysIcon className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{meetingTitle}</span>
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          {!task.owner && !done && (
            <span className="rounded bg-warning-soft px-1 text-[10px] font-semibold text-warning">Unassigned</span>
          )}
          <PersonAvatar name={task.owner} size="sm" />
        </span>
      </div>
    </>
  );
}

export function SortableTaskCard({ task, meetingTitle, showMeeting }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler<HTMLDivElement> | undefined}
      className={cn(
        "group/card relative rounded-xl border bg-card p-2.5 shadow-xs transition-[box-shadow,transform,opacity] duration-150 hover:-translate-y-px hover:shadow-md",
        task.status === "done" && "bg-muted/40 opacity-75 shadow-none hover:opacity-100",
        isDragging && "opacity-40",
      )}
    >
      <TaskCardBody task={task} meetingTitle={meetingTitle} showMeeting={showMeeting} />
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move "${task.title}". Press space, then arrow keys to move between columns`}
        className="absolute top-2 right-1.5 z-10 grid size-6 cursor-grab place-items-center rounded text-muted-foreground opacity-0 outline-none group-hover/card:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

export function TaskCardOverlay({ task, meetingTitle }: Props) {
  return (
    <div className="relative rotate-[1.5deg] cursor-grabbing rounded-xl border bg-card p-2.5 shadow-xl ring-1 ring-primary/30">
      <TaskCardBody task={task} meetingTitle={meetingTitle} />
    </div>
  );
}

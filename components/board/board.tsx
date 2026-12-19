"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useMemo, useState } from "react";
import { StatusIcon } from "@/components/common/status-icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { groupByStatus } from "@/lib/selectors";
import { moveTask } from "@/lib/store";
import { STATUS_LABELS, TASK_STATUSES, type Task, type TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AddTaskInline } from "./add-task-inline";
import { SortableTaskCard, TaskCardOverlay } from "./task-card";

type Props = {
  tasks: Task[];
  meetingTitles: Record<string, string>;
  showMeeting?: boolean;
  /** Fields applied to tasks created from the "Add task" buttons. */
  preset?: Partial<Task>;
};

const EMPTY_COPY: Record<TaskStatus, string> = {
  todo: "Nothing waiting. Drop a task here.",
  in_progress: "Nothing in progress.",
  done: "Completed tasks land here.",
};

function Column({
  status,
  tasks,
  meetingTitles,
  showMeeting,
  preset,
}: { status: TaskStatus; tasks: Task[] } & Omit<Props, "tasks">) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${status}`, data: { status } });
  return (
    <section
      aria-label={`${STATUS_LABELS[status]}, ${tasks.length} tasks`}
      className={cn(
        "flex min-h-40 flex-col rounded-2xl bg-surface p-2 transition-colors",
        isOver && "bg-primary/5 ring-2 ring-primary/20",
      )}
    >
      <header className="flex items-center gap-2 px-1.5 pt-1 pb-2.5">
        <StatusIcon status={status} />
        <h2 className="text-[13px] font-semibold">{STATUS_LABELS[status]}</h2>
        <span className="text-xs text-muted-foreground tabular-nums">{tasks.length}</span>
      </header>
      <SortableContext id={status} items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex flex-1 flex-col gap-2">
          {tasks.map((t) => (
            <SortableTaskCard
              key={t.id}
              task={t}
              meetingTitle={t.meeting_id ? meetingTitles[t.meeting_id] : undefined}
              showMeeting={showMeeting}
            />
          ))}
          {tasks.length === 0 && (
            <p className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
              {EMPTY_COPY[status]}
            </p>
          )}
        </div>
      </SortableContext>
      <div className="mt-2">
        <AddTaskInline status={status} preset={preset} />
      </div>
    </section>
  );
}

export function Board({ tasks, meetingTitles, showMeeting = true, preset }: Props) {
  const groups = useMemo(() => groupByStatus(tasks), [tasks]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = activeId ? tasks.find((t) => t.id === activeId) : null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over) return;
    const id = String(active.id);
    const from = active.data.current?.status as TaskStatus;
    const overId = String(over.id);

    if (overId.startsWith("column:")) {
      const to = overId.slice(7) as TaskStatus;
      if (to !== from) moveTask(id, to);
      return;
    }
    const to = (over.data.current?.status ?? from) as TaskStatus;
    const column = groups[to];
    if (to === from) {
      const oldIndex = column.findIndex((t) => t.id === id);
      const newIndex = column.findIndex((t) => t.id === overId);
      if (oldIndex === newIndex) return;
      const reordered = arrayMove(column, oldIndex, newIndex);
      moveTask(id, to, reordered[newIndex + 1]?.id ?? null);
    } else {
      moveTask(id, to, overId);
    }
  };

  const columnProps = { meetingTitles, showMeeting, preset };

  return (
    <>
      {/* Desktop / tablet: three columns with drag and drop */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="hidden gap-3 md:grid md:grid-cols-3">
          {TASK_STATUSES.map((s) => (
            <Column key={s} status={s} tasks={groups[s]} {...columnProps} />
          ))}
        </div>
        <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
          {active ? (
            <TaskCardOverlay task={active} meetingTitle={active.meeting_id ? meetingTitles[active.meeting_id] : undefined} />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Mobile: columns become tabs; status changes via the dropdown */}
      <Tabs defaultValue="todo" className="md:hidden">
        <TabsList className="w-full">
          {TASK_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s} className="flex-1 gap-1.5">
              <StatusIcon status={s} className="size-3.5" />
              {STATUS_LABELS[s]}
              <span className="text-muted-foreground tabular-nums">{groups[s].length}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
          {TASK_STATUSES.map((s) => (
            <TabsContent key={s} value={s} className="mt-2">
              <Column status={s} tasks={groups[s]} {...columnProps} />
            </TabsContent>
          ))}
        </DndContext>
      </Tabs>
    </>
  );
}

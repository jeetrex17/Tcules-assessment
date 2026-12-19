"use client";

import { formatDistanceToNow } from "date-fns";
import { ArrowUpRightIcon, QuoteIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/dates";
import { listPeople } from "@/lib/selectors";
import { updateTask, useWorkspace } from "@/lib/store";
import type { Task } from "@/lib/types";
import { openTask, useUi } from "@/lib/ui-store";
import { deleteTaskWithUndo } from "./task-actions";
import { DeadlinePicker, OwnerPicker, PrioritySelect, StatusSelect } from "./task-fields";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] items-center gap-2 py-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Side sheet editor for a single task. Every field saves as you edit. */
export function TaskSheet() {
  const id = useUi((s) => s.openTaskId);
  const ws = useWorkspace();
  const task = ws?.tasks.find((t) => t.id === id) ?? null;

  return (
    <Sheet open={Boolean(task)} onOpenChange={(open) => !open && openTask(null)}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {task && ws && <TaskEditor key={task.id} task={task} people={listPeople(ws)} meeting={ws.meetings.find((m) => m.id === task.meeting_id)} />}
      </SheetContent>
    </Sheet>
  );
}

function TaskEditor({
  task,
  people,
  meeting,
}: {
  task: Task;
  people: string[];
  meeting?: { id: string; title: string; meeting_date: string };
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");

  const saveTitle = () => {
    const next = title.trim();
    if (!next) return setTitle(task.title);
    if (next !== task.title) updateTask(task.id, { title: next });
  };
  const saveDescription = () => {
    const next = description.trim() || null;
    if (next !== task.description) updateTask(task.id, { description: next });
  };

  return (
    <>
      <SheetHeader className="gap-1 border-b px-5 pt-5 pb-4">
        <SheetDescription className="flex items-center gap-1.5 text-xs">
          {meeting ? (
            <>
              From
              <Link
                href={`/meetings/${meeting.id}`}
                onClick={() => openTask(null)}
                className="inline-flex items-center gap-0.5 font-medium text-foreground underline-offset-2 hover:underline"
              >
                {meeting.title}
                <ArrowUpRightIcon className="size-3" aria-hidden />
              </Link>
              · {formatDate(meeting.meeting_date)}
            </>
          ) : (
            "Added manually"
          )}
        </SheetDescription>
        <SheetTitle className="sr-only">Edit task</SheetTitle>
        <textarea
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          rows={2}
          aria-label="Task title"
          className="-mx-1.5 resize-none rounded-md px-1.5 py-1 text-lg leading-snug font-semibold tracking-tight outline-none hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </SheetHeader>

      <div className="space-y-1 border-b px-5 py-4">
        <Row label="Status">
          <StatusSelect value={task.status} onChange={(status) => updateTask(task.id, { status })} />
        </Row>
        <Row label="Owner">
          <OwnerPicker value={task.owner} people={people} onChange={(owner) => updateTask(task.id, { owner })} />
        </Row>
        <Row label="Deadline">
          <div className="flex items-center gap-2">
            <DeadlinePicker
              value={task.deadline}
              status={task.status}
              onChange={(deadline) => updateTask(task.id, { deadline })}
            />
            {task.deadline_text && (
              <span className="truncate text-xs text-muted-foreground" title="As said in the meeting">
                &ldquo;{task.deadline_text}&rdquo;
              </span>
            )}
          </div>
        </Row>
        <Row label="Priority">
          <PrioritySelect value={task.priority} onChange={(priority) => updateTask(task.id, { priority })} />
        </Row>
      </div>

      <div className="space-y-5 px-5 py-4">
        <div className="space-y-1.5">
          <label htmlFor="task-description" className="text-xs font-medium text-muted-foreground">
            Description
          </label>
          <Textarea
            id="task-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={saveDescription}
            placeholder="Add details, links or acceptance criteria…"
            className="min-h-24 resize-y text-sm"
          />
        </div>

        {task.source_quote && (
          <figure className="space-y-1.5">
            <figcaption className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <QuoteIcon className="size-3.5" aria-hidden />
              Evidence from the meeting
            </figcaption>
            <blockquote className="rounded-lg border-l-2 border-primary/60 bg-muted/60 px-3 py-2 text-sm leading-relaxed text-foreground/90">
              {task.source_quote}
            </blockquote>
          </figure>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
        <span>Updated {formatDistanceToNow(new Date(task.updated_at), { addSuffix: true })}</span>
        <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => deleteTaskWithUndo(task.id)}>
          <Trash2Icon data-icon="inline-start" />
          Delete
        </Button>
      </div>
    </>
  );
}

"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { createTask } from "@/lib/store";
import type { Task, TaskStatus } from "@/lib/types";

/** "+ Add task" that turns into an input; Enter creates, Esc cancels. */
export function AddTaskInline({ status, preset }: { status: TaskStatus; preset?: Partial<Task> }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");

  const submit = () => {
    const value = title.trim();
    if (value) {
      createTask({ ...preset, title: value, status });
      toast.success("Task added", { description: value });
    }
    setTitle("");
    setEditing(false);
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex h-8 w-full items-center gap-1.5 rounded-lg px-2 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <PlusIcon className="size-3.5" aria-hidden />
        Add task
      </button>
    );
  }

  return (
    <input
      autoFocus
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={submit}
      onKeyDown={(e) => {
        if (e.key === "Enter") submit();
        if (e.key === "Escape") {
          e.stopPropagation();
          setTitle("");
          setEditing(false);
        }
      }}
      placeholder="Task title, then Enter"
      aria-label="New task title"
      className="h-9 w-full rounded-lg border bg-card px-2.5 text-[13px] shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    />
  );
}

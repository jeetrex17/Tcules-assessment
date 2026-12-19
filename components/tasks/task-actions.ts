"use client";

import { toast } from "sonner";
import { deleteTask, restoreTask } from "@/lib/store";
import { openTask } from "@/lib/ui-store";

/** Deletes a task and offers a 5-second undo (no confirm dialog). */
export function deleteTaskWithUndo(id: string) {
  const removed = deleteTask(id);
  openTask(null);
  if (!removed) return;
  toast("Task deleted", {
    description: removed.title,
    duration: 5000,
    action: { label: "Undo", onClick: () => restoreTask(removed) },
  });
}

/** Pure derived-data helpers for the workspace. */
import { differenceInCalendarDays } from "date-fns";
import { getDeadlineState, parseDateOnly } from "./dates";
import type { WorkspaceState } from "./demo-data";
import type { Priority, Task, TaskStatus } from "./types";

export const UNASSIGNED = "__unassigned__";

export type DueFilter = "overdue" | "this-week" | "no-date" | null;

export type TaskFilters = {
  q: string;
  owners: string[]; // may include UNASSIGNED
  priorities: Priority[];
  due: DueFilter;
  meetingId: string | null;
};

export const EMPTY_FILTERS: TaskFilters = { q: "", owners: [], priorities: [], due: null, meetingId: null };

export function activeFilterCount(f: TaskFilters): number {
  return (f.q ? 1 : 0) + f.owners.length + f.priorities.length + (f.due ? 1 : 0) + (f.meetingId ? 1 : 0);
}

export function filterTasks(tasks: Task[], f: TaskFilters, today = new Date()): Task[] {
  const q = f.q.trim().toLowerCase();
  return tasks.filter((t) => {
    if (q && !`${t.title} ${t.description ?? ""} ${t.owner ?? ""}`.toLowerCase().includes(q)) return false;
    if (f.owners.length && !f.owners.includes(t.owner ?? UNASSIGNED)) return false;
    if (f.priorities.length && !f.priorities.includes(t.priority)) return false;
    if (f.meetingId && t.meeting_id !== f.meetingId) return false;
    if (f.due === "overdue" && getDeadlineState(t.deadline, t.status, today) !== "overdue") return false;
    if (f.due === "no-date" && t.deadline) return false;
    if (f.due === "this-week") {
      const date = parseDateOnly(t.deadline);
      if (!date || t.status === "done") return false;
      if (differenceInCalendarDays(date, today) > 7) return false;
    }
    return true;
  });
}

export function byPosition(a: Task, b: Task) {
  return a.position - b.position;
}

export function groupByStatus(tasks: Task[]): Record<TaskStatus, Task[]> {
  const groups: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], done: [] };
  for (const t of [...tasks].sort(byPosition)) groups[t.status].push(t);
  return groups;
}

/** Everyone known to the workspace: attendees plus task owners. */
export function listPeople(ws: WorkspaceState): string[] {
  const names = new Set<string>();
  ws.meetings.forEach((m) => m.attendees.forEach((a) => names.add(a)));
  ws.tasks.forEach((t) => t.owner && names.add(t.owner));
  return [...names].sort((a, b) => a.localeCompare(b));
}

export type PersonStats = {
  name: string;
  open: number;
  inProgress: number;
  done: number;
  overdue: number;
  dueSoon: number;
  total: number;
};

export function personStats(tasks: Task[], name: string | null, today = new Date()): PersonStats {
  const mine = tasks.filter((t) => t.owner === name);
  const states = mine.map((t) => getDeadlineState(t.deadline, t.status, today));
  return {
    name: name ?? UNASSIGNED,
    open: mine.filter((t) => t.status === "todo").length,
    inProgress: mine.filter((t) => t.status === "in_progress").length,
    done: mine.filter((t) => t.status === "done").length,
    overdue: states.filter((s) => s === "overdue").length,
    dueSoon: states.filter((s) => s === "due-soon").length,
    total: mine.length,
  };
}

export function meetingProgress(tasks: Task[], meetingId: string) {
  const mine = tasks.filter((t) => t.meeting_id === meetingId);
  const done = mine.filter((t) => t.status === "done").length;
  return { total: mine.length, done, ratio: mine.length ? done / mine.length : 0 };
}

export function workspaceStats(tasks: Task[], today = new Date()) {
  const open = tasks.filter((t) => t.status !== "done");
  return {
    open: open.length,
    overdue: open.filter((t) => getDeadlineState(t.deadline, t.status, today) === "overdue").length,
    unassigned: open.filter((t) => !t.owner).length,
    dueSoon: open.filter((t) => getDeadlineState(t.deadline, t.status, today) === "due-soon").length,
    done: tasks.length - open.length,
  };
}

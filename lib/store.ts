"use client";

/**
 * Client-side workspace store (demo mode, no auth).
 * State lives in localStorage so the demo survives refreshes. All mutations
 * go through these functions, so swapping to the Supabase API later only
 * changes this file.
 */
import { useSyncExternalStore } from "react";
import { createDemoWorkspace, type WorkspaceState } from "./demo-data";
import { parseTranscript } from "./transcript";
import type {
  Decision,
  ExtractedDecision,
  ExtractedTask,
  Task,
  TaskStatus,
  TaskUpdate,
  WorkspaceMeeting,
} from "./types";

const STORAGE_KEY = "meeting-action-tracker:v1";
const POSITION_STEP = 1000;

let state: WorkspaceState | null = null;
const listeners = new Set<() => void>();

function load(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceState;
      if (parsed?.version === 1 && Array.isArray(parsed.tasks)) return parsed;
    }
  } catch {
    // Corrupt or unavailable storage: fall back to demo data.
  }
  return createDemoWorkspace();
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked; the in-memory state still works.
  }
}

function set(updater: (s: WorkspaceState) => WorkspaceState) {
  state = updater(getState());
  persist();
  listeners.forEach((l) => l());
}

function getState(): WorkspaceState {
  if (!state) state = load();
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns null during server render / before hydration, so callers show skeletons. */
export function useWorkspace(): WorkspaceState | null {
  return useSyncExternalStore(subscribe, getState, () => null);
}

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

/* ------------------------------- Tasks ------------------------------- */

export function updateTask(id: string, patch: TaskUpdate) {
  set((s) => ({
    ...s,
    tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, updated_at: now() } : t)),
  }));
}

/** Moves a task to a status column, before `beforeId` (or to the end). */
export function moveTask(id: string, status: TaskStatus, beforeId: string | null = null) {
  set((s) => {
    const column = s.tasks
      .filter((t) => t.status === status && t.id !== id)
      .sort((a, b) => a.position - b.position);
    let position: number;
    const index = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
    if (index === -1) {
      position = (column.at(-1)?.position ?? 0) + POSITION_STEP;
    } else {
      const prev = column[index - 1]?.position ?? column[index].position - POSITION_STEP;
      position = (prev + column[index].position) / 2;
    }
    return {
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, status, position, updated_at: now() } : t)),
    };
  });
}

export function createTask(input: Partial<Task> & { title: string }): Task {
  const s = getState();
  const status = input.status ?? "todo";
  const last = s.tasks.filter((t) => t.status === status).reduce((m, t) => Math.max(m, t.position), 0);
  const task: Task = {
    id: uid(),
    meeting_id: null,
    description: null,
    owner: null,
    deadline: null,
    deadline_text: null,
    priority: "medium",
    source_quote: null,
    created_at: now(),
    updated_at: now(),
    ...input,
    status,
    position: last + POSITION_STEP,
  };
  set((st) => ({ ...st, tasks: [...st.tasks, task] }));
  return task;
}

export function deleteTask(id: string): Task | undefined {
  const task = getState().tasks.find((t) => t.id === id);
  set((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  return task;
}

export function restoreTask(task: Task) {
  set((s) => (s.tasks.some((t) => t.id === task.id) ? s : { ...s, tasks: [...s.tasks, task] }));
}

/* ------------------------------ Meetings ----------------------------- */

export type NewMeetingInput = {
  title: string;
  meeting_date: string;
  raw_notes: string;
  summary: string;
  tasks: ExtractedTask[];
  decisions: ExtractedDecision[];
};

export function createMeeting(input: NewMeetingInput): string {
  const id = uid();
  const created = now();
  const transcript = parseTranscript(input.raw_notes);
  const owners = input.tasks.map((t) => t.owner).filter((o): o is string => Boolean(o));
  const attendees = [...new Set([...(transcript?.map((s) => s.speaker) ?? []), ...owners])];

  const decisions: Decision[] = input.decisions.map((d) => ({
    id: uid(),
    meeting_id: id,
    text: d.text,
    source_quote: d.source_quote,
  }));

  const meeting: WorkspaceMeeting = {
    id,
    title: input.title,
    meeting_date: input.meeting_date,
    raw_notes: input.raw_notes,
    summary: input.summary || null,
    created_at: created,
    attendees,
    source_type: transcript ? "transcript" : "notes",
    transcript,
    decisions,
  };

  set((s) => {
    const base = s.tasks.filter((t) => t.status === "todo").reduce((m, t) => Math.max(m, t.position), 0);
    const tasks: Task[] = input.tasks.map((t, i) => ({
      ...t,
      id: uid(),
      meeting_id: id,
      status: "todo",
      position: base + (i + 1) * POSITION_STEP,
      created_at: created,
      updated_at: created,
    }));
    return { ...s, meetings: [meeting, ...s.meetings], tasks: [...s.tasks, ...tasks] };
  });
  return id;
}

export function updateMeeting(id: string, patch: Partial<Pick<WorkspaceMeeting, "title" | "summary">>) {
  set((s) => ({ ...s, meetings: s.meetings.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
}

export function deleteMeeting(id: string) {
  const s = getState();
  const snapshot = { meeting: s.meetings.find((m) => m.id === id), tasks: s.tasks.filter((t) => t.meeting_id === id) };
  set((st) => ({
    ...st,
    meetings: st.meetings.filter((m) => m.id !== id),
    tasks: st.tasks.filter((t) => t.meeting_id !== id),
  }));
  return snapshot;
}

export function restoreMeeting(snapshot: ReturnType<typeof deleteMeeting>) {
  if (!snapshot.meeting) return;
  const meeting = snapshot.meeting;
  set((s) => ({ ...s, meetings: [meeting, ...s.meetings], tasks: [...s.tasks, ...snapshot.tasks] }));
}

/* ------------------------------ Workspace ---------------------------- */

export function resetDemoWorkspace() {
  set(() => createDemoWorkspace());
}

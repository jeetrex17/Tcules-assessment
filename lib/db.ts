import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CreateMeetingRequest,
  Decision,
  Meeting,
  MeetingSummary,
  Task,
  TaskInput,
  TaskUpdate,
} from "./types";

/**
 * All data access goes through these repository functions, so the storage
 * layer can be swapped without touching routes or UI. The service-role key
 * never leaves the server; RLS stays enabled with no public policies.
 */

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("Not found.");
  return result.data;
}

const POSITION_STEP = 1000;

/* ----------------------------- Meetings ----------------------------- */

export async function listMeetings(): Promise<MeetingSummary[]> {
  const rows = unwrap(
    await db()
      .from("meetings")
      .select("id, title, meeting_date, tasks(status)")
      .order("meeting_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ) as Array<Pick<Meeting, "id" | "title" | "meeting_date"> & { tasks: { status: string }[] }>;

  return rows.map(({ tasks, ...meeting }) => ({
    ...meeting,
    task_count: tasks.length,
    done_count: tasks.filter((t) => t.status === "done").length,
  }));
}

export async function getMeeting(
  id: string,
): Promise<{ meeting: Meeting; tasks: Task[]; decisions: Decision[] } | null> {
  const meeting = await db().from("meetings").select("*").eq("id", id).maybeSingle();
  if (meeting.error) throw new Error(meeting.error.message);
  if (!meeting.data) return null;

  const [tasks, decisions] = await Promise.all([
    db().from("tasks").select("*").eq("meeting_id", id).order("position"),
    db().from("decisions").select("*").eq("meeting_id", id),
  ]);
  return {
    meeting: meeting.data as Meeting,
    tasks: unwrap(tasks) as Task[],
    decisions: unwrap(decisions) as Decision[],
  };
}

/** Saves a reviewed extraction in one go; rolls the meeting back if a child insert fails. */
export async function createMeetingWithItems(input: CreateMeetingRequest): Promise<Meeting> {
  const meeting = unwrap(
    await db()
      .from("meetings")
      .insert({
        title: input.title,
        meeting_date: input.meeting_date,
        raw_notes: input.raw_notes,
        summary: input.summary,
      })
      .select()
      .single(),
  ) as Meeting;

  try {
    if (input.tasks.length) {
      const tasks = input.tasks.map((task, i) => ({
        ...task,
        meeting_id: meeting.id,
        position: (i + 1) * POSITION_STEP,
      }));
      const { error } = await db().from("tasks").insert(tasks);
      if (error) throw new Error(error.message);
    }
    if (input.decisions.length) {
      const decisions = input.decisions.map((d) => ({ ...d, meeting_id: meeting.id }));
      const { error } = await db().from("decisions").insert(decisions);
      if (error) throw new Error(error.message);
    }
  } catch (error) {
    await db().from("meetings").delete().eq("id", meeting.id); // cascades
    throw error;
  }
  return meeting;
}

export async function deleteMeeting(id: string): Promise<void> {
  const { error } = await db().from("meetings").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ------------------------------- Tasks ------------------------------ */

export async function listTasks(filter: { meetingId?: string } = {}): Promise<Task[]> {
  let query = db().from("tasks").select("*").order("position").order("created_at");
  if (filter.meetingId) query = query.eq("meeting_id", filter.meetingId);
  return unwrap(await query) as Task[];
}

export async function createTask(input: TaskInput & { meeting_id?: string | null }): Promise<Task> {
  const last = await db()
    .from("tasks")
    .select("position")
    .eq("status", input.status)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = (last.data?.position ?? 0) + POSITION_STEP;
  return unwrap(
    await db().from("tasks").insert({ ...input, position }).select().single(),
  ) as Task;
}

export async function updateTask(id: string, patch: TaskUpdate): Promise<Task> {
  return unwrap(await db().from("tasks").update(patch).eq("id", id).select().single()) as Task;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await db().from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Distinct owners, for the owner combobox and filters. */
export async function listOwners(): Promise<string[]> {
  const rows = unwrap(await db().from("tasks").select("owner").not("owner", "is", null)) as {
    owner: string;
  }[];
  return [...new Set(rows.map((r) => r.owner))].sort((a, b) => a.localeCompare(b));
}

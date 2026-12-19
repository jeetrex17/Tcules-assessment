import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Shared enums                                                        */
/* ------------------------------------------------------------------ */

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TaskStatus = z.enum(TASK_STATUSES);
export type TaskStatus = z.infer<typeof TaskStatus>;

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Completed",
};

export const PRIORITIES = ["low", "medium", "high"] as const;
export const Priority = z.enum(PRIORITIES);
export type Priority = z.infer<typeof Priority>;

/* ------------------------------------------------------------------ */
/* LLM output schema                                                   */
/* Groq uses strict JSON schema: every field is required, so missing  */
/* values are expressed with .nullable(), never .optional(). Keep it  */
/* free of string constraints the provider may not support.           */
/* ------------------------------------------------------------------ */

export const LlmTask = z.object({
  title: z.string().describe("Imperative action, under 80 characters"),
  description: z.string().nullable(),
  owner: z
    .string()
    .nullable()
    .describe("A single person's name exactly as written; null if not stated"),
  deadline: z
    .string()
    .nullable()
    .describe("ISO date yyyy-mm-dd resolved against the meeting date; null if none"),
  deadline_text: z
    .string()
    .nullable()
    .describe("The original deadline phrase from the notes, e.g. 'by next Friday'"),
  priority: Priority,
  source_quote: z.string().describe("Verbatim span from the notes this task came from"),
});

export const LlmDecision = z.object({
  text: z.string(),
  source_quote: z.string(),
});

export const LlmExtraction = z.object({
  suggested_title: z.string(),
  summary: z.string().describe("One or two sentences"),
  tasks: z.array(LlmTask),
  decisions: z.array(LlmDecision),
});
export type LlmExtraction = z.infer<typeof LlmExtraction>;

/* ------------------------------------------------------------------ */
/* App-side (post-processed) extraction result                         */
/* ------------------------------------------------------------------ */

export type ExtractedTask = {
  title: string;
  description: string | null;
  owner: string | null;
  deadline: string | null;
  deadline_text: string | null;
  priority: Priority;
  source_quote: string | null;
};

export type ExtractedDecision = {
  text: string;
  source_quote: string | null;
};

export type ExtractionResult = {
  suggested_title: string;
  summary: string;
  tasks: ExtractedTask[];
  decisions: ExtractedDecision[];
};

/* ------------------------------------------------------------------ */
/* API inputs                                                          */
/* ------------------------------------------------------------------ */

const IsoDate = z.iso.date();

export const NOTES_MIN = 20;
export const NOTES_MAX = 20_000;

export const ExtractRequest = z.object({
  notes: z
    .string()
    .trim()
    .min(NOTES_MIN, `Notes need at least ${NOTES_MIN} characters to find action items.`)
    .max(NOTES_MAX, `Notes are limited to ${NOTES_MAX.toLocaleString()} characters.`),
  meetingDate: IsoDate,
  title: z.string().trim().max(200).optional(),
});
export type ExtractRequest = z.infer<typeof ExtractRequest>;

export const TaskInput = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().default(null),
  owner: z.string().trim().max(100).nullable().default(null),
  deadline: IsoDate.nullable().default(null),
  deadline_text: z.string().max(200).nullable().default(null),
  status: TaskStatus.default("todo"),
  priority: Priority.default("medium"),
  source_quote: z.string().max(2000).nullable().default(null),
});
export type TaskInput = z.infer<typeof TaskInput>;

export const TaskUpdate = TaskInput.partial().extend({
  position: z.number().optional(),
});
export type TaskUpdate = z.infer<typeof TaskUpdate>;

export const CreateMeetingRequest = z.object({
  title: z.string().trim().min(1).max(200),
  meeting_date: IsoDate,
  raw_notes: z.string().min(1).max(NOTES_MAX),
  summary: z.string().max(2000).nullable().default(null),
  tasks: z.array(TaskInput).max(200),
  decisions: z
    .array(z.object({ text: z.string().trim().min(1), source_quote: z.string().nullable() }))
    .max(100),
});
export type CreateMeetingRequest = z.infer<typeof CreateMeetingRequest>;

/* ------------------------------------------------------------------ */
/* Database rows                                                       */
/* ------------------------------------------------------------------ */

export type Meeting = {
  id: string;
  title: string;
  meeting_date: string;
  raw_notes: string;
  summary: string | null;
  created_at: string;
};

export type Task = {
  id: string;
  meeting_id: string | null;
  title: string;
  description: string | null;
  owner: string | null;
  deadline: string | null;
  deadline_text: string | null;
  status: TaskStatus;
  priority: Priority;
  source_quote: string | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export type Decision = {
  id: string;
  meeting_id: string;
  text: string;
  source_quote: string | null;
};

/* ------------------------------------------------------------------ */
/* Workspace (client) model                                            */
/* ------------------------------------------------------------------ */

export type TranscriptSegment = {
  id: string;
  speaker: string;
  time: string | null; // "00:04:12" as written in the transcript
  text: string;
};

export type SourceType = "notes" | "transcript";

/** A meeting as the UI uses it: decisions and parsed transcript inline. */
export type WorkspaceMeeting = Meeting & {
  attendees: string[];
  source_type: SourceType;
  transcript: TranscriptSegment[] | null;
  decisions: Decision[];
};

export type ExtractionMode = "ai" | "rules";
export type ExtractionResponse = ExtractionResult & { mode: ExtractionMode };

/** Meeting row plus task counts, for the sidebar. */
export type MeetingSummary = Pick<Meeting, "id" | "title" | "meeting_date"> & {
  task_count: number;
  done_count: number;
};

/** Consistent API response shape. */
export type ApiResult<T> = { data: T } | { error: string };

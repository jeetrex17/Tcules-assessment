import "server-only";

import { groq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { format, parseISO } from "date-fns";
import { postprocessExtraction } from "./postprocess";
import { extractWithRules } from "./rules-extract";
import { LlmExtraction, type ExtractRequest, type ExtractionResponse } from "./types";

const DEFAULT_MODEL = "openai/gpt-oss-120b";
const TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = `You turn raw meeting notes into structured, trackable work.

Extract:
- tasks: concrete action items someone must do after the meeting.
- decisions: things the group agreed or decided. A decision is not a task.
- suggested_title: a short meeting title (3-6 words).
- summary: one or two sentences on what the meeting was about.

Rules for tasks:
- title: an imperative action under 80 characters, e.g. "Send revised pricing deck to client".
- owner: one person's name exactly as written in the notes. NEVER guess.
  "We", "team", "everyone", "someone" or an unnamed role is NOT an owner: use null.
- deadline: an ISO date (yyyy-mm-dd) ONLY if a deadline is stated. Resolve relative
  phrases ("Friday", "next week", "end of month") against the meeting date given below.
  "Next week" with no day means the Friday of next week. If no deadline is stated, use null.
- deadline_text: the original deadline phrase, or null.
- priority: "high" if urgent, blocking, or a customer/release commitment; "low" if
  explicitly optional or nice-to-have; otherwise "medium".
- source_quote: copy the sentence(s) the task came from VERBATIM from the notes.
- Merge duplicates. Split one sentence into several tasks when different people own parts.
- Ignore pure status updates and things already done.
- If there are no action items, return an empty tasks array. Do not invent work.

The input may be free-form notes or a speaker-labelled transcript ("Name: text").
In a transcript, when a speaker commits themselves ("I'll", "I will", "let me"),
that speaker is the owner.`;

export class ExtractionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function extractFromNotes(input: ExtractRequest): Promise<ExtractionResponse> {
  // No key configured: fall back to offline rules so the demo always works.
  if (!process.env.GROQ_API_KEY) {
    const raw = extractWithRules(input.notes, input.meetingDate);
    return { ...postprocessExtraction(raw, input.notes), mode: "rules" };
  }

  const meetingDay = format(parseISO(input.meetingDate), "EEEE");
  const prompt = [
    `Meeting date: ${input.meetingDate} (${meetingDay})`,
    input.title ? `Meeting title: ${input.title}` : null,
    "",
    "Meeting notes:",
    '"""',
    input.notes,
    '"""',
  ]
    .filter((line) => line !== null)
    .join("\n");

  try {
    const result = await generateText({
      model: groq(process.env.GROQ_MODEL || DEFAULT_MODEL),
      system: SYSTEM_PROMPT,
      prompt,
      output: Output.object({ schema: LlmExtraction }),
      temperature: 0,
      timeout: TIMEOUT_MS,
    });

    // Re-validate: never trust provider-side validation alone.
    const parsed = LlmExtraction.safeParse(result.output);
    if (!parsed.success) {
      throw new ExtractionError("The AI returned an unexpected format. Please try again.", 502);
    }
    return { ...postprocessExtraction(parsed.data, input.notes), mode: "ai" };
  } catch (error) {
    if (error instanceof ExtractionError) throw error;
    // Log the error type only, never the notes content.
    console.error("[extract] model call failed:", error instanceof Error ? error.name : "unknown");
    throw new ExtractionError(
      "We couldn't reach the AI service right now. Your notes are safe, so please try again.",
      502,
    );
  }
}

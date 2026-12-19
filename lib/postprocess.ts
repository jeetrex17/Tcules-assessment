/**
 * Pure post-processing of the LLM output. No server-only imports, so it
 * is unit-testable. The model's output is never trusted as-is.
 */
import { parseDateOnly } from "./dates";
import type { ExtractionResult, ExtractedTask, LlmExtraction } from "./types";

/** Words that are not a single accountable owner. */
const NON_OWNERS = new Set([
  "we", "us", "our", "team", "the team", "everyone", "everybody", "someone",
  "somebody", "all", "anyone", "tbd", "tba", "n/a", "na", "none", "unknown",
  "unassigned", "they", "them", "you", "i", "me",
]);

function capitalizeWord(word: string): string {
  // Keep deliberate mixed casing ("McDonald", "DeSouza"); fix all-lower / all-upper.
  const isUniform = word === word.toLowerCase() || word === word.toUpperCase();
  if (!isUniform) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function normalizeOwner(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/^@/, "").replace(/\s+/g, " ").trim();
  if (!cleaned || NON_OWNERS.has(cleaned.toLowerCase())) return null;
  return cleaned
    .split(" ")
    .map((part) => part.split("-").map(capitalizeWord).join("-"))
    .join(" ");
}

export function normalizeDeadline(raw: string | null | undefined): string | null {
  return parseDateOnly(raw?.trim()) ? raw!.trim() : null;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\p{L}\p{N}'"@]+/gu, " ")
    .trim();
}

/** Keep the quote only if it really appears in the notes (whitespace/punctuation tolerant). */
export function verifyQuote(quote: string | null | undefined, notes: string): string | null {
  if (!quote) return null;
  const trimmed = quote.trim();
  if (!trimmed) return null;
  return normalizeForMatch(notes).includes(normalizeForMatch(trimmed)) ? trimmed : null;
}

function cleanText(value: string | null | undefined, max: number): string | null {
  const text = value?.replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function postprocessExtraction(raw: LlmExtraction, notes: string): ExtractionResult {
  const seen = new Set<string>();
  const tasks: ExtractedTask[] = [];

  for (const task of raw.tasks) {
    const title = cleanText(task.title, 120);
    if (!title) continue;
    const owner = normalizeOwner(task.owner);
    const key = `${title.toLowerCase()}|${owner?.toLowerCase() ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);

    tasks.push({
      title,
      description: cleanText(task.description, 1000),
      owner,
      deadline: normalizeDeadline(task.deadline),
      deadline_text: cleanText(task.deadline_text, 200),
      priority: task.priority,
      source_quote: verifyQuote(task.source_quote, notes),
    });
  }

  const decisions = raw.decisions
    .map((d) => ({ text: cleanText(d.text, 500), source_quote: verifyQuote(d.source_quote, notes) }))
    .filter((d): d is { text: string; source_quote: string | null } => d.text !== null);

  return {
    suggested_title: cleanText(raw.suggested_title, 120) ?? "Untitled meeting",
    summary: cleanText(raw.summary, 600) ?? "",
    tasks,
    decisions,
  };
}

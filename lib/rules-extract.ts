/**
 * Offline, rule-based extraction. Used when no AI key is configured so the
 * demo always works. It is deliberately conservative: it only picks up
 * sentences that clearly assign work, and never guesses owners.
 */
import { addDays, endOfMonth, format, nextDay, parseISO, type Day } from "date-fns";
import { parseTranscript } from "./transcript";
import type { LlmExtraction, Priority } from "./types";

const WEEKDAYS: Record<string, Day> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
};

const DEADLINE =
  /\b(?:by|before|due|until|on)?\s*(today|tomorrow|tonight|eod|end of (?:the )?day|eow|end of (?:the )?week|end of (?:the )?month|next week|(?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:'s)?)\b/i;

export function resolveDeadline(phrase: string, meetingDate: string): string | null {
  const base = parseISO(meetingDate);
  const p = phrase.toLowerCase().replace(/'s$/, "").trim();
  const iso = (d: Date) => format(d, "yyyy-MM-dd");

  if (p === "today" || p === "tonight" || p === "eod" || /end of (the )?day/.test(p)) return iso(base);
  if (p === "tomorrow") return iso(addDays(base, 1));
  if (p === "eow" || /end of (the )?week/.test(p)) return iso(nextDayOrSame(base, 5));
  if (/end of (the )?month/.test(p)) return iso(endOfMonth(base));
  if (p === "next week") return iso(addDays(nextDayOrSame(base, 5), 7));

  const next = p.startsWith("next ");
  const day = WEEKDAYS[p.replace(/^next\s+/, "")];
  if (day === undefined) return null;
  const date = nextDay(base, day);
  return iso(next && differenceInDaysSafe(date, base) < 7 ? addDays(date, 7) : date);
}

function nextDayOrSame(base: Date, day: Day): Date {
  return base.getDay() === day ? base : nextDay(base, day);
}

function differenceInDaysSafe(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

function priorityOf(text: string): Priority {
  if (/\b(blocking|blocker|urgent|asap|critical|before (the )?release|top priority)\b/i.test(text)) return "high";
  if (/\b(nice to have|if time allows|optional|when possible|low priority)\b/i.test(text)) return "low";
  return "medium";
}

const STRIP_LEAD = /^\s*(?:[-*•]|\d+[.)])?\s*(?:action(?: item)?s?|todo|to-do|ai)\s*[:\-]\s*/i;
const NAME = "([A-Z][a-z]+(?:\\s[A-Z][a-z]+)?)";
const ASSIGN = new RegExp(
  `^${NAME}\\s+(?:will|'ll|to|needs to|need to|should|must|is going to|has to|can)\\s+(.+)$`,
);
const NAMED_COLON = new RegExp(`^${NAME}\\s*[:\\-–]\\s+(.+)$`);
const SELF_ASSIGN = /^(?:i(?:'ll| will| can| am going to|'m going to)|let me)\s+(.+)$/i;
const UNOWNED = /^(?:someone|somebody|we|the team|team)\s+(?:should|needs? to|must|will|has to)\s+(.+)$/i;

function cleanAction(action: string, deadlinePhrase: string | null): string {
  let text = action.replace(/\s+/g, " ").trim();
  if (deadlinePhrase) {
    text = text.replace(new RegExp(`[,;]?\\s*(?:by|before|due|until|on)?\\s*${escapeRegex(deadlinePhrase)}.*$`, "i"), "");
  }
  text = text.replace(/[.;,!\s]+$/, "").replace(/^(?:also|then|please)\s+/i, "");
  // "Nice to have: Arjun could ..." leftovers
  text = text.replace(/\b(?:if time allows|this is blocking the release)\b.*$/i, "").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitSentences(text: string): string[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z])/))
    .map((s) => s.trim())
    .filter(Boolean);
}

export function extractWithRules(notes: string, meetingDate: string): LlmExtraction {
  const transcript = parseTranscript(notes);
  const units: { speaker: string | null; text: string }[] = transcript
    ? transcript.flatMap((seg) => splitSentences(seg.text).map((text) => ({ speaker: seg.speaker, text })))
    : splitSentences(notes).map((text) => ({ speaker: null, text }));

  const tasks: LlmExtraction["tasks"] = [];
  const decisions: LlmExtraction["decisions"] = [];

  for (const unit of units) {
    const raw = unit.text;
    const body = raw.replace(STRIP_LEAD, "").replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^nice to have:\s*/i, "");

    if (/\b(agreed|decided|decision|we'll go with|going with)\b/i.test(body) && !ASSIGN.test(body)) {
      const text = body
        .replace(/^(?:we\s+)?(?:agreed|decided)\s+(?:to|that)\s+/i, "")
        .replace(/\.$/, "")
        .replace(/^\w/, (c) => c.toUpperCase());
      decisions.push({ text, source_quote: raw });
      continue;
    }

    let owner: string | null = null;
    let action: string | null = null;
    let m: RegExpExecArray | null;

    if ((m = ASSIGN.exec(body))) [owner, action] = [m[1], m[2]];
    else if (unit.speaker && (m = SELF_ASSIGN.exec(body))) [owner, action] = [unit.speaker, m[1]];
    else if ((m = UNOWNED.exec(body))) action = m[1];
    else if (STRIP_LEAD.test(raw) && (m = NAMED_COLON.exec(body))) [owner, action] = [m[1], m[2]];
    else if (STRIP_LEAD.test(raw)) action = body;

    if (!action || action.length < 6) continue;
    if (owner && ["We", "Team", "Someone", "Everyone", "Next", "Recap"].includes(owner)) owner = null;

    const deadlineMatch = DEADLINE.exec(action);
    const phrase = deadlineMatch?.[1] ?? null;
    const title = cleanAction(action, phrase);
    if (title.length < 4) continue;

    tasks.push({
      title: title.length > 80 ? `${title.slice(0, 79).trimEnd()}…` : title,
      description: null,
      owner,
      deadline: phrase ? resolveDeadline(phrase, meetingDate) : null,
      deadline_text: deadlineMatch ? deadlineMatch[0].trim() : null,
      priority: priorityOf(raw),
      source_quote: raw,
    });
  }

  const firstLine = notes.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? "";
  const titleCandidate = firstLine.replace(/^#+\s*/, "").replace(/:$/, "");
  const suggested =
    titleCandidate.length > 3 && titleCandidate.length <= 60 && !transcript ? titleCandidate : "Team meeting";

  return {
    suggested_title: suggested,
    summary: `Found ${tasks.length} action item${tasks.length === 1 ? "" : "s"} and ${decisions.length} decision${decisions.length === 1 ? "" : "s"} using offline rules.`,
    tasks,
    decisions,
  };
}

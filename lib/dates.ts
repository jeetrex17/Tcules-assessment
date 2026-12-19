import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import type { TaskStatus } from "./types";

export type DeadlineState = "none" | "done" | "overdue" | "due-soon" | "upcoming";

/** Days ahead (inclusive) that count as "due soon". */
export const DUE_SOON_DAYS = 2;

/** Parse a yyyy-mm-dd string as a local calendar date; null if invalid. */
export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = parseISO(value);
  return isValid(date) && format(date, "yyyy-MM-dd") === value ? date : null;
}

export function getDeadlineState(
  deadline: string | null,
  status: TaskStatus,
  today: Date = new Date(),
): DeadlineState {
  const date = parseDateOnly(deadline);
  if (!date) return "none";
  if (status === "done") return "done";
  const days = differenceInCalendarDays(date, today);
  if (days < 0) return "overdue";
  if (days <= DUE_SOON_DAYS) return "due-soon";
  return "upcoming";
}

/** Short human label, e.g. "Overdue · 2d", "Due today", "Fri, 26 Dec". */
export function deadlineLabel(
  deadline: string | null,
  status: TaskStatus,
  today: Date = new Date(),
): string {
  const date = parseDateOnly(deadline);
  if (!date) return "No deadline";
  const days = differenceInCalendarDays(date, today);
  if (status !== "done") {
    if (days < 0) return `Overdue · ${Math.abs(days)}d`;
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
  }
  return formatDate(deadline);
}

/** "Fri, 26 Dec" (adds the year when it differs from the current one). */
export function formatDate(value: string | null, today: Date = new Date()): string {
  const date = parseDateOnly(value);
  if (!date) return "";
  return date.getFullYear() === today.getFullYear()
    ? format(date, "EEE, d MMM")
    : format(date, "EEE, d MMM yyyy");
}

export function todayIso(today: Date = new Date()): string {
  return format(today, "yyyy-MM-dd");
}

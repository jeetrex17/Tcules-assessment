import { describe, expect, it } from "vitest";
import { deadlineLabel, getDeadlineState } from "./dates";

const today = new Date(2026, 11, 19); // Sat, 19 Dec 2026

describe("getDeadlineState", () => {
  it("classifies deadlines relative to today", () => {
    expect(getDeadlineState(null, "todo", today)).toBe("none");
    expect(getDeadlineState("2026-12-17", "todo", today)).toBe("overdue");
    expect(getDeadlineState("2026-12-21", "in_progress", today)).toBe("due-soon");
    expect(getDeadlineState("2026-12-30", "todo", today)).toBe("upcoming");
  });

  it("never marks completed tasks as overdue", () => {
    expect(getDeadlineState("2026-12-01", "done", today)).toBe("done");
  });
});

describe("deadlineLabel", () => {
  it("gives short human labels", () => {
    expect(deadlineLabel("2026-12-17", "todo", today)).toBe("Overdue · 2d");
    expect(deadlineLabel("2026-12-19", "todo", today)).toBe("Due today");
    expect(deadlineLabel("2026-12-26", "todo", today)).toBe("Sat, 26 Dec");
    expect(deadlineLabel(null, "todo", today)).toBe("No deadline");
  });
});

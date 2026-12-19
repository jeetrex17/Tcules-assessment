import { describe, expect, it } from "vitest";
import { normalizeDeadline, normalizeOwner, postprocessExtraction, verifyQuote } from "./postprocess";

describe("normalizeOwner", () => {
  it("title-cases names and strips @ and extra spaces", () => {
    expect(normalizeOwner("  priya ")).toBe("Priya");
    expect(normalizeOwner("@ARJUN  mehta")).toBe("Arjun Mehta");
    expect(normalizeOwner("McDonald")).toBe("McDonald");
  });

  it("rejects groups and pronouns instead of inventing an owner", () => {
    for (const value of ["we", "Team", "someone", "everyone", "TBD", "", null]) {
      expect(normalizeOwner(value)).toBeNull();
    }
  });
});

describe("normalizeDeadline", () => {
  it("keeps valid ISO dates and drops invalid ones", () => {
    expect(normalizeDeadline("2026-12-26")).toBe("2026-12-26");
    expect(normalizeDeadline("2026-02-30")).toBeNull();
    expect(normalizeDeadline("next Friday")).toBeNull();
    expect(normalizeDeadline(null)).toBeNull();
  });
});

describe("verifyQuote", () => {
  const notes = "Arjun will set up the feature flag  by Wednesday.\nMeera to finalise mockups.";

  it("accepts quotes that differ only in case, spacing or punctuation", () => {
    expect(verifyQuote("arjun will set up the feature flag by wednesday", notes)).toBe(
      "arjun will set up the feature flag by wednesday",
    );
  });

  it("rejects quotes that are not in the notes", () => {
    expect(verifyQuote("Rahul will deploy on Monday", notes)).toBeNull();
  });
});

describe("postprocessExtraction", () => {
  it("dedupes tasks and cleans every field", () => {
    const result = postprocessExtraction(
      {
        suggested_title: "Sprint planning",
        summary: "Planned the checkout revamp.",
        tasks: [
          {
            title: "Set up feature flag",
            description: null,
            owner: "arjun",
            deadline: "2026-12-23",
            deadline_text: "by Wednesday",
            priority: "high",
            source_quote: "Arjun will set up the feature flag by Wednesday",
          },
          {
            title: "set up feature flag",
            description: null,
            owner: "Arjun",
            deadline: null,
            deadline_text: null,
            priority: "medium",
            source_quote: "made up",
          },
          {
            title: "Investigate analytics",
            description: null,
            owner: "someone",
            deadline: "soon",
            deadline_text: "soon",
            priority: "low",
            source_quote: "made up",
          },
        ],
        decisions: [{ text: "Drop PayPal", source_quote: "not in notes" }],
      },
      "Arjun will set up the feature flag by Wednesday.",
    );

    expect(result.tasks).toHaveLength(2);
    expect(result.tasks[0]).toMatchObject({ owner: "Arjun", deadline: "2026-12-23" });
    expect(result.tasks[1]).toMatchObject({ owner: null, deadline: null, source_quote: null });
    expect(result.decisions[0].source_quote).toBeNull();
  });
});

/**
 * Demo workspace. Dates are generated relative to "today" so overdue,
 * due-soon and completed states always look realistic.
 */
import { addDays, format, subDays } from "date-fns";
import { SAMPLE_NOTES } from "./sample-notes";
import { parseTranscript } from "./transcript";
import type { Priority, Task, TaskStatus, WorkspaceMeeting } from "./types";

export const DEMO_USER = "Priya Shah";

export const DEMO_PEOPLE = [
  "Priya Shah",
  "Arjun Mehta",
  "Meera Iyer",
  "Rahul Verma",
  "Sam Carter",
  "Neha Kapoor",
];

type SeedTask = {
  title: string;
  owner: string | null;
  due: number | null; // days from today
  deadline_text?: string;
  status: TaskStatus;
  priority: Priority;
  quote: string | null;
  description?: string;
};

const LAUNCH_TRANSCRIPT = `[00:00:06] Priya Shah: Quick sync on the Q1 launch. Where are we on pricing?
[00:00:31] Sam Carter: Pricing page copy is drafted. I'll get legal sign-off on the new terms by Monday.
[00:01:12] Arjun Mehta: Billing migration is done in staging. I will run the production dry run on Wednesday.
[00:01:48] Neha Kapoor: We agreed to launch in India and Southeast Asia first, then Europe in phase two.
[00:02:20] Priya Shah: Right. Rahul, can you own the load test before launch? That's critical.
[00:02:27] Rahul Verma: Yes, I'll run the load test at 5x traffic and share results by Friday.
[00:03:05] Meera Iyer: I'll update the onboarding screens with the new plan names.
[00:03:40] Priya Shah: Someone needs to prepare the support FAQ for the new plans.
[00:04:02] Priya Shah: Great, let's reconvene next week.`;

const FEEDBACK_TRANSCRIPT = `[00:00:03] Neha Kapoor: I grouped this month's customer feedback into three themes: search, exports and mobile.
[00:00:40] Arjun Mehta: Search latency is the biggest complaint. I'll profile the search API this week.
[00:01:15] Meera Iyer: For exports, people want CSV with custom columns. I can sketch the export settings panel.
[00:01:52] Priya Shah: We decided exports are the Q2 priority, mobile polish moves to Q3.
[00:02:30] Rahul Verma: There's also a crash on Android 14 when uploading photos. That one is urgent.
[00:02:41] Priya Shah: Agreed, that needs an owner today. Let's figure it out after standup.
[00:03:10] Neha Kapoor: I will email the top ten accounts to thank them for the feedback.`;

function iso(date: Date) {
  return format(date, "yyyy-MM-dd");
}

function buildTasks(meetingId: string, seeds: SeedTask[], today: Date, createdAt: string): Task[] {
  return seeds.map((s, i) => ({
    id: `${meetingId}-t${i + 1}`,
    meeting_id: meetingId,
    title: s.title,
    description: s.description ?? null,
    owner: s.owner,
    deadline: s.due === null ? null : iso(addDays(today, s.due)),
    deadline_text: s.deadline_text ?? null,
    status: s.status,
    priority: s.priority,
    source_quote: s.quote,
    position: (i + 1) * 1000,
    created_at: createdAt,
    updated_at: createdAt,
  }));
}

export function createDemoWorkspace(today: Date = new Date()) {
  const launchDate = subDays(today, 6);
  const checkoutDate = subDays(today, 2);
  const feedbackDate = today;
  const ts = (d: Date) => d.toISOString();

  const meetings: WorkspaceMeeting[] = [
    {
      id: "m-feedback",
      title: "Customer feedback review",
      meeting_date: iso(feedbackDate),
      raw_notes: FEEDBACK_TRANSCRIPT,
      summary:
        "Reviewed this month's feedback themes. Exports become the Q2 priority, search latency gets profiled, and an urgent Android upload crash still needs an owner.",
      created_at: ts(feedbackDate),
      attendees: ["Neha Kapoor", "Arjun Mehta", "Meera Iyer", "Priya Shah", "Rahul Verma"],
      source_type: "transcript",
      transcript: parseTranscript(FEEDBACK_TRANSCRIPT),
      decisions: [
        {
          id: "m-feedback-d1",
          meeting_id: "m-feedback",
          text: "Exports are the Q2 priority; mobile polish moves to Q3",
          source_quote: "We decided exports are the Q2 priority, mobile polish moves to Q3.",
        },
      ],
    },
    {
      id: "m-checkout",
      title: "Sprint planning: Checkout revamp",
      meeting_date: iso(checkoutDate),
      raw_notes: SAMPLE_NOTES,
      summary:
        "Planned the one-page checkout rollout behind a 10% feature flag. PayPal is dropped for this release; regression tests on payment retry are blocking.",
      created_at: ts(checkoutDate),
      attendees: ["Priya Shah", "Arjun Mehta", "Meera Iyer", "Rahul Verma", "Sam Carter"],
      source_type: "notes",
      transcript: null,
      decisions: [
        {
          id: "m-checkout-d1",
          meeting_id: "m-checkout",
          text: "Ship the one-page checkout behind a feature flag to 10% of users first",
          source_quote: "Agreed to ship the new one-page checkout behind a feature flag to 10% of users first.",
        },
        {
          id: "m-checkout-d2",
          meeting_id: "m-checkout",
          text: "Drop PayPal support for this release and revisit next quarter",
          source_quote: "Decided to drop PayPal support for this release and revisit next quarter.",
        },
      ],
    },
    {
      id: "m-launch",
      title: "Q1 launch sync",
      meeting_date: iso(launchDate),
      raw_notes: LAUNCH_TRANSCRIPT,
      summary:
        "Launch readiness check: billing migration is in staging, load testing is critical, and the rollout starts with India and Southeast Asia.",
      created_at: ts(launchDate),
      attendees: ["Priya Shah", "Sam Carter", "Arjun Mehta", "Neha Kapoor", "Rahul Verma", "Meera Iyer"],
      source_type: "transcript",
      transcript: parseTranscript(LAUNCH_TRANSCRIPT),
      decisions: [
        {
          id: "m-launch-d1",
          meeting_id: "m-launch",
          text: "Launch in India and Southeast Asia first, Europe in phase two",
          source_quote: "We agreed to launch in India and Southeast Asia first, then Europe in phase two.",
        },
      ],
    },
  ];

  const tasks: Task[] = [
    ...buildTasks(
      "m-feedback",
      [
        { title: "Profile the search API latency", owner: "Arjun Mehta", due: 4, deadline_text: "this week", status: "todo", priority: "high", quote: "Search latency is the biggest complaint. I'll profile the search API this week." },
        { title: "Sketch the export settings panel", owner: "Meera Iyer", due: null, status: "todo", priority: "medium", quote: "For exports, people want CSV with custom columns. I can sketch the export settings panel." },
        { title: "Fix Android 14 crash when uploading photos", owner: null, due: 0, deadline_text: "today", status: "todo", priority: "high", quote: "There's also a crash on Android 14 when uploading photos. That one is urgent." },
        { title: "Email top ten accounts to thank them for feedback", owner: "Neha Kapoor", due: null, status: "in_progress", priority: "low", quote: "I will email the top ten accounts to thank them for the feedback." },
      ],
      today,
      ts(feedbackDate),
    ),
    ...buildTasks(
      "m-checkout",
      [
        { title: "Set up the feature flag and rollout config", owner: "Arjun Mehta", due: 1, deadline_text: "by Wednesday", status: "in_progress", priority: "medium", quote: "Arjun will set up the feature flag and the rollout config by Wednesday." },
        { title: "Finalise the mobile checkout mockups", owner: "Meera Iyer", due: 2, deadline_text: "before Friday", status: "in_progress", priority: "medium", quote: "Meera to finalise the mobile checkout mockups before Friday." },
        { title: "Write regression tests for the payment retry flow", owner: "Rahul Verma", due: -1, status: "todo", priority: "high", quote: "Rahul needs to write regression tests for the payment retry flow. This is blocking the release.", description: "Blocking the release. Cover retry after timeout, card decline and duplicate submit." },
        { title: "Update the launch timeline doc and share with leadership", owner: "Priya Shah", due: 3, deadline_text: "by end of week", status: "todo", priority: "medium", quote: "Priya will update the launch timeline doc and share it with leadership by end of week." },
        { title: "Draft the in-app announcement copy", owner: "Sam Carter", due: 6, deadline_text: "by next Tuesday", status: "todo", priority: "medium", quote: "Sam will draft the in-app announcement copy by next Tuesday." },
        { title: "Investigate double-firing checkout analytics events", owner: null, due: null, status: "todo", priority: "medium", quote: "Someone should look into why checkout analytics events are double-firing." },
        { title: "Clean up the old cart API endpoints", owner: "Arjun Mehta", due: null, status: "todo", priority: "low", quote: "Nice to have: Arjun could clean up the old cart API endpoints if time allows." },
      ],
      today,
      ts(checkoutDate),
    ),
    ...buildTasks(
      "m-launch",
      [
        { title: "Get legal sign-off on the new pricing terms", owner: "Sam Carter", due: -3, deadline_text: "by Monday", status: "done", priority: "high", quote: "Pricing page copy is drafted. I'll get legal sign-off on the new terms by Monday." },
        { title: "Run the production billing dry run", owner: "Arjun Mehta", due: -2, deadline_text: "on Wednesday", status: "done", priority: "high", quote: "Billing migration is done in staging. I will run the production dry run on Wednesday." },
        { title: "Run load test at 5x traffic and share results", owner: "Rahul Verma", due: -1, deadline_text: "by Friday", status: "in_progress", priority: "high", quote: "Yes, I'll run the load test at 5x traffic and share results by Friday." },
        { title: "Update onboarding screens with new plan names", owner: "Meera Iyer", due: null, status: "done", priority: "medium", quote: "I'll update the onboarding screens with the new plan names." },
        { title: "Prepare the support FAQ for the new plans", owner: "Priya Shah", due: 1, status: "todo", priority: "medium", quote: "Someone needs to prepare the support FAQ for the new plans.", description: "Picked up after the meeting since nobody owned it." },
      ],
      today,
      ts(launchDate),
    ),
  ];

  return { version: 1 as const, currentUser: DEMO_USER, meetings, tasks };
}

export type WorkspaceState = ReturnType<typeof createDemoWorkspace>;

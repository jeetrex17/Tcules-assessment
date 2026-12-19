"use client";

import { CalendarX2Icon } from "lucide-react";
import Link from "next/link";
import { TaskWorkspace } from "@/components/board/task-workspace";
import { EmptyState } from "@/components/common/empty-state";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/common/page";
import { AvatarStack } from "@/components/common/person-avatar";
import { ProgressRing } from "@/components/common/progress-ring";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { meetingProgress } from "@/lib/selectors";
import { useWorkspace } from "@/lib/store";
import { AiSummaryCard, TranscriptHeader } from "./ai-summary";
import { SourceView } from "./source-view";

export function MeetingView({ id }: { id: string }) {
  const ws = useWorkspace();
  if (!ws) return <PageSkeleton variant="detail" />;
  const meeting = ws.meetings.find((m) => m.id === id);
  if (!meeting) {
    return (
      <PageContainer>
        <EmptyState
          icon={CalendarX2Icon}
          title="Meeting not found"
          description="It may have been deleted, or the demo data was reset."
          actions={
            <Button asChild>
              <Link href="/">Back to all tasks</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }
  const tasks = ws.tasks.filter((t) => t.meeting_id === id);
  const p = meetingProgress(ws.tasks, id);

  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={`${formatDate(meeting.meeting_date)} · ${meeting.source_type === "transcript" ? "Transcript" : "Notes"}`}
        title={meeting.title}
        actions={
          <div className="flex items-center gap-3 text-sm">
            <AvatarStack names={meeting.attendees} />
            <span className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
              <ProgressRing value={p.ratio} size={18} /> {p.done}/{p.total} done
            </span>
          </div>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <TaskWorkspace
          ws={ws}
          tasks={tasks}
          showMeetingFilter={false}
          showMeeting={false}
          preset={{ meeting_id: id }}
        />
        <aside className="space-y-4">
          <AiSummaryCard summary={meeting.summary} decisions={meeting.decisions} />
          <section className="rounded-xl border bg-card p-4">
            <TranscriptHeader isTranscript={meeting.source_type === "transcript"} hint="Highlighted lines are the evidence for a task." />
            <SourceView
              text={meeting.raw_notes}
              transcript={meeting.transcript}
              quotes={tasks.map((t) => t.source_quote)}
              activeIndex={null}
              className="max-h-[60vh]"
            />
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}

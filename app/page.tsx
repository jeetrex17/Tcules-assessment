"use client";

import { ClipboardPasteIcon, PlusIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { TaskWorkspace } from "@/components/board/task-workspace";
import { EmptyState } from "@/components/common/empty-state";
import { Kbd, PageContainer, PageHeader, PageSkeleton } from "@/components/common/page";
import { StatStrip } from "@/components/common/stat-strip";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/store";

export default function AllTasksPage() {
  const ws = useWorkspace();
  if (!ws) return <PageSkeleton />;

  return (
    <PageContainer className="space-y-5">
      <PageHeader
        title="All tasks"
        description={`${ws.tasks.length} action items from ${ws.meetings.length} meetings`}
        actions={
          <Button asChild>
            <Link href="/new">
              <PlusIcon data-icon="inline-start" />
              New meeting
              <Kbd className="ml-1 border-white/20 bg-white/15 text-primary-foreground/80">N</Kbd>
            </Link>
          </Button>
        }
      />

      {ws.tasks.length === 0 && ws.meetings.length === 0 ? (
        <EmptyState
          icon={ClipboardPasteIcon}
          title="No meetings yet"
          description="Paste notes or a transcript and we'll pull out the tasks, owners and deadlines for you to review."
          actions={
            <>
              <Button asChild>
                <Link href="/new">Paste your first notes →</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/new?sample=notes">
                  <SparklesIcon data-icon="inline-start" />
                  Try sample notes
                </Link>
              </Button>
            </>
          }
        />
      ) : (
        <>
          <StatStrip tasks={ws.tasks} />
          <TaskWorkspace ws={ws} tasks={ws.tasks} />
        </>
      )}
    </PageContainer>
  );
}

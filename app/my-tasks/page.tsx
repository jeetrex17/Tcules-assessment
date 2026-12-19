"use client";

import { TaskWorkspace } from "@/components/board/task-workspace";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/common/page";
import { PersonAvatar } from "@/components/common/person-avatar";
import { StatStrip } from "@/components/common/stat-strip";
import { useWorkspace } from "@/lib/store";

export default function MyTasksPage() {
  const ws = useWorkspace();
  if (!ws) return <PageSkeleton />;

  const mine = ws.tasks.filter((t) => t.owner === ws.currentUser);
  const firstName = ws.currentUser.split(" ")[0];

  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <PersonAvatar name={ws.currentUser} size="xs" />
            {ws.currentUser}
          </span>
        }
        title={`Good to see you, ${firstName}`}
        description="Everything assigned to you across meetings, by status."
      />
      <StatStrip tasks={mine} showUnassigned={false} />
      <TaskWorkspace
        ws={ws}
        tasks={mine}
        hideOwnerFilter
        preset={{ owner: ws.currentUser }}
      />
    </PageContainer>
  );
}

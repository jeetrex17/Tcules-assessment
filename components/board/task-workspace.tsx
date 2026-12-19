"use client";

import { SearchXIcon } from "lucide-react";
import { useEffect, useMemo } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import type { WorkspaceState } from "@/lib/demo-data";
import { activeFilterCount, filterTasks, listPeople, workspaceStats, type TaskFilters } from "@/lib/selectors";
import type { Task } from "@/lib/types";
import { resetFilters, useUi } from "@/lib/ui-store";
import { Board } from "./board";
import { FilterBar } from "./filter-bar";
import { OwnerList } from "./owner-list";

type Props = {
  ws: WorkspaceState;
  /** The task set this page is about (all, mine, one meeting). */
  tasks: Task[];
  /** Filters this page starts with (reset on mount). */
  initialFilters?: Partial<TaskFilters>;
  preset?: Partial<Task>;
  hideOwnerFilter?: boolean;
  showMeetingFilter?: boolean;
  showMeeting?: boolean;
};

/** Filter bar + board or owner view, shared by All tasks, My tasks and meeting pages. */
export function TaskWorkspace({
  ws,
  tasks,
  initialFilters,
  preset,
  hideOwnerFilter,
  showMeetingFilter = true,
  showMeeting = true,
}: Props) {
  const filters = useUi((s) => s.filters);
  const view = useUi((s) => s.view);
  const initialKey = JSON.stringify(initialFilters ?? {});

  // Each page starts from its own filters.
  useEffect(() => {
    resetFilters(JSON.parse(initialKey) as Partial<TaskFilters>);
  }, [initialKey]);

  const meetingTitles = useMemo(
    () => Object.fromEntries(ws.meetings.map((m) => [m.id, m.title])),
    [ws.meetings],
  );
  const filtered = useMemo(() => filterTasks(tasks, filters), [tasks, filters]);
  const stats = workspaceStats(tasks);

  return (
    <div className="space-y-4">
      <FilterBar
        people={listPeople(ws)}
        meetings={showMeetingFilter ? ws.meetings : undefined}
        hideOwner={hideOwnerFilter}
        counts={{ overdue: stats.overdue, unassigned: stats.unassigned }}
      />
      {activeFilterCount(filters) > 0 && filtered.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title="No tasks match these filters"
          description="Try removing a filter or searching for something else."
          actions={
            <Button variant="outline" size="sm" onClick={() => resetFilters()}>
              Clear filters
            </Button>
          }
        />
      ) : view === "list" ? (
        <OwnerList tasks={filtered} meetingTitles={meetingTitles} />
      ) : (
        <Board tasks={filtered} meetingTitles={meetingTitles} preset={preset} showMeeting={showMeeting} />
      )}
    </div>
  );
}

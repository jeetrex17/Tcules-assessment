"use client";

import {
  AlertCircleIcon,
  CalendarClockIcon,
  ChevronDownIcon,
  KanbanSquareIcon,
  SearchIcon,
  UserRoundXIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { PersonAvatar } from "@/components/common/person-avatar";
import { PRIORITY_LABELS, PriorityIcon } from "@/components/common/priority-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { activeFilterCount, UNASSIGNED, type DueFilter, type TaskFilters } from "@/lib/selectors";
import { PRIORITIES, type Priority } from "@/lib/types";
import { resetFilters, setFilters, setView, useUi, type BoardView } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

function Chip({
  active,
  onClick,
  children,
  tone = "default",
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  tone?: "default" | "danger" | "warning";
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        !active && "bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
        active && tone === "default" && "border-primary/40 bg-primary/10 text-primary",
        active && tone === "danger" && "border-danger/40 bg-danger-soft text-danger",
        active && tone === "warning" && "border-warning/40 bg-warning-soft text-warning",
      )}
    >
      {children}
    </button>
  );
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

type Props = {
  people: string[];
  meetings?: { id: string; title: string }[];
  hideOwner?: boolean;
  counts: { overdue: number; unassigned: number };
};

export function FilterBar({ people, meetings, hideOwner = false, counts }: Props) {
  const filters = useUi((s) => s.filters);
  const view = useUi((s) => s.view);
  const setDue = (due: DueFilter) => setFilters({ due: filters.due === due ? null : due });
  const ownerLabel =
    filters.owners.length === 0
      ? "Owner"
      : filters.owners.length === 1
        ? filters.owners[0] === UNASSIGNED
          ? "Unassigned"
          : filters.owners[0].split(" ")[0]
        : `${filters.owners.length} owners`;

  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filter tasks">
      <label className="relative">
        <span className="sr-only">Filter tasks by text</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value })}
          placeholder="Filter tasks…"
          className="h-7 w-40 rounded-full border bg-background pr-3 pl-7 text-xs outline-none placeholder:text-muted-foreground focus-visible:w-56 focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:transition-[width]"
        />
      </label>

      {!hideOwner && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                filters.owners.length ? "border-primary/40 bg-primary/10 text-primary" : "bg-background text-muted-foreground hover:bg-accent",
              )}
            >
              <UsersIcon className="size-3.5" aria-hidden />
              {ownerLabel}
              <ChevronDownIcon className="size-3" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Filter by owner</DropdownMenuLabel>
            {people.map((p) => (
              <DropdownMenuCheckboxItem
                key={p}
                checked={filters.owners.includes(p)}
                onCheckedChange={() => setFilters({ owners: toggle(filters.owners, p) })}
                onSelect={(e) => e.preventDefault()}
              >
                <PersonAvatar name={p} size="xs" />
                {p}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={filters.owners.includes(UNASSIGNED)}
              onCheckedChange={() => setFilters({ owners: toggle(filters.owners, UNASSIGNED) })}
              onSelect={(e) => e.preventDefault()}
            >
              <PersonAvatar name={null} size="xs" />
              Unassigned
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              filters.priorities.length ? "border-primary/40 bg-primary/10 text-primary" : "bg-background text-muted-foreground hover:bg-accent",
            )}
          >
            <PriorityIcon priority="high" className="size-3.5 text-current" />
            {filters.priorities.length ? filters.priorities.map((p) => PRIORITY_LABELS[p]).join(", ") : "Priority"}
            <ChevronDownIcon className="size-3" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          {[...PRIORITIES].reverse().map((p: Priority) => (
            <DropdownMenuCheckboxItem
              key={p}
              checked={filters.priorities.includes(p)}
              onCheckedChange={() => setFilters({ priorities: toggle(filters.priorities, p) })}
              onSelect={(e) => e.preventDefault()}
            >
              <PriorityIcon priority={p} />
              {PRIORITY_LABELS[p]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Chip active={filters.due === "overdue"} onClick={() => setDue("overdue")} tone="danger">
        <AlertCircleIcon className="size-3.5" aria-hidden />
        Overdue
        {counts.overdue > 0 && <span className="tabular-nums">{counts.overdue}</span>}
      </Chip>
      <Chip active={filters.due === "this-week"} onClick={() => setDue("this-week")}>
        <CalendarClockIcon className="size-3.5" aria-hidden />
        Due this week
      </Chip>
      {!hideOwner && (
        <Chip
          active={filters.owners.length === 1 && filters.owners[0] === UNASSIGNED}
          onClick={() =>
            setFilters({ owners: filters.owners.length === 1 && filters.owners[0] === UNASSIGNED ? [] : [UNASSIGNED] })
          }
          tone="warning"
        >
          <UserRoundXIcon className="size-3.5" aria-hidden />
          Unassigned
          {counts.unassigned > 0 && <span className="tabular-nums">{counts.unassigned}</span>}
        </Chip>
      )}

      {meetings && meetings.length > 0 && (
        <select
          value={filters.meetingId ?? ""}
          onChange={(e) => setFilters({ meetingId: e.target.value || null })}
          aria-label="Filter by meeting"
          className={cn(
            "h-7 max-w-48 rounded-full border bg-background px-2.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            filters.meetingId ? "border-primary/40 text-primary" : "text-muted-foreground",
          )}
        >
          <option value="">All meetings</option>
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      )}

      {activeFilterCount(filters) > 0 && (
        <Button variant="ghost" size="xs" onClick={() => resetFilters()} className="text-muted-foreground">
          <XIcon data-icon="inline-start" />
          Clear
        </Button>
      )}

      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        value={view}
        onValueChange={(v) => v && setView(v as BoardView)}
        className="ml-auto"
        aria-label="Layout"
      >
        <ToggleGroupItem value="board" aria-label="Board by status" className="gap-1.5 px-2.5 text-xs">
          <KanbanSquareIcon className="size-3.5" />
          Board
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label="Group by owner" className="gap-1.5 px-2.5 text-xs">
          <UsersIcon className="size-3.5" />
          By owner
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export type { TaskFilters };

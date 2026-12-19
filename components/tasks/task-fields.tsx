"use client";

import { addDays, format, nextMonday } from "date-fns";
import { CalendarIcon, CheckIcon, UserRoundPlusIcon, XIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DeadlineChip } from "@/components/common/deadline-chip";
import { PersonAvatar } from "@/components/common/person-avatar";
import { PRIORITY_LABELS, PriorityIcon } from "@/components/common/priority-icon";
import { StatusIcon } from "@/components/common/status-icon";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { parseDateOnly } from "@/lib/dates";
import { PRIORITIES, STATUS_LABELS, TASK_STATUSES, type Priority, type TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const triggerClass =
  "inline-flex h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 text-[13px] outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-accent";

/* ------------------------------- Status ------------------------------ */

export function StatusSelect({
  value,
  onChange,
  compact = false,
}: {
  value: TaskStatus;
  onChange: (s: TaskStatus) => void;
  compact?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(triggerClass, compact && "size-6 justify-center px-0")}
        aria-label={`Status: ${STATUS_LABELS[value]}. Change status`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StatusIcon status={value} />
        {!compact && <span>{STATUS_LABELS[value]}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as TaskStatus)}>
          {TASK_STATUSES.map((s) => (
            <DropdownMenuRadioItem key={s} value={s}>
              <StatusIcon status={s} />
              {STATUS_LABELS[s]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------ Priority ----------------------------- */

export function PrioritySelect({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={triggerClass} aria-label={`Priority: ${PRIORITY_LABELS[value]}. Change priority`}>
        <PriorityIcon priority={value} />
        <span>{PRIORITY_LABELS[value]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as Priority)}>
          {[...PRIORITIES].reverse().map((p) => (
            <DropdownMenuRadioItem key={p} value={p}>
              <PriorityIcon priority={p} />
              {PRIORITY_LABELS[p]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------- Owner ------------------------------- */

/** Combobox: pick an existing person or type a new name. */
export function OwnerPicker({
  value,
  people,
  onChange,
  trigger,
  warnWhenEmpty = true,
}: {
  value: string | null;
  people: string[];
  onChange: (owner: string | null) => void;
  trigger?: ReactNode;
  warnWhenEmpty?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const exists = people.some((p) => p.toLowerCase() === typed.toLowerCase());

  const pick = (owner: string | null) => {
    onChange(owner);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className={cn(triggerClass, !value && warnWhenEmpty && "bg-warning-soft text-warning hover:bg-warning-soft/80")}
            aria-label={value ? `Owner: ${value}. Change owner` : "Unassigned. Assign owner"}
          >
            <PersonAvatar name={value} size="xs" />
            <span className="truncate">{value ?? "Unassigned"}</span>
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <Command>
          <CommandInput placeholder="Assign to…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty className="py-3 text-center text-xs text-muted-foreground">
              Type a name to add someone new.
            </CommandEmpty>
            {typed && !exists && (
              <CommandGroup>
                <CommandItem value={`__new__${typed}`} onSelect={() => pick(typed)}>
                  <UserRoundPlusIcon />
                  Assign to &ldquo;{typed}&rdquo;
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup heading="People">
              {people.map((p) => (
                <CommandItem key={p} value={p} onSelect={() => pick(p)}>
                  <PersonAvatar name={p} size="xs" />
                  {p}
                  {p === value && <CheckIcon className="ml-auto" />}
                </CommandItem>
              ))}
            </CommandGroup>
            {value && (
              <CommandGroup>
                <CommandItem value="__unassign__" onSelect={() => pick(null)}>
                  <XIcon />
                  Remove owner
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------ Deadline ----------------------------- */

const iso = (d: Date) => format(d, "yyyy-MM-dd");

export function DeadlinePicker({
  value,
  status = "todo",
  onChange,
  warnWhenEmpty = true,
}: {
  value: string | null;
  status?: TaskStatus;
  onChange: (deadline: string | null) => void;
  warnWhenEmpty?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseDateOnly(value) ?? undefined;
  const today = new Date();
  const quick = [
    { label: "Today", date: today },
    { label: "Tomorrow", date: addDays(today, 1) },
    { label: "Next week", date: nextMonday(today) },
  ];

  const pick = (d: string | null) => {
    onChange(d);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(triggerClass, !value && warnWhenEmpty && "bg-warning-soft text-warning hover:bg-warning-soft/80")}
          aria-label={value ? "Change deadline" : "No deadline. Set deadline"}
        >
          {value ? (
            <DeadlineChip deadline={value} status={status} className="-mx-1" />
          ) : (
            <>
              <CalendarIcon className="size-3.5" aria-hidden />
              <span>No deadline</span>
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex gap-1 border-b p-2">
          {quick.map((q) => (
            <Button key={q.label} size="xs" variant="outline" onClick={() => pick(iso(q.date))}>
              {q.label}
            </Button>
          ))}
        </div>
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(d) => d && pick(iso(d))}
        />
        {value && (
          <div className="border-t p-2">
            <Button size="xs" variant="ghost" className="w-full" onClick={() => pick(null)}>
              <XIcon data-icon="inline-start" />
              Clear deadline
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

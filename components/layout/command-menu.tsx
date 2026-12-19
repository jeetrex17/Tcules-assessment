"use client";

import {
  CalendarDaysIcon,
  CheckCircle2Icon,
  LayoutGridIcon,
  MoonIcon,
  PlusIcon,
  UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { PersonAvatar } from "@/components/common/person-avatar";
import { StatusIcon } from "@/components/common/status-icon";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { formatDate } from "@/lib/dates";
import { useWorkspace } from "@/lib/store";
import { openTask, setCommandOpen, useUi } from "@/lib/ui-store";

export function CommandMenu() {
  const open = useUi((s) => s.commandOpen);
  const ws = useWorkspace();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const run = (fn: () => void) => {
    setCommandOpen(false);
    fn();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setCommandOpen}
      title="Search"
      description="Search tasks, meetings and actions"
    >
      <CommandInput placeholder="Search tasks, meetings, people…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => run(() => router.push("/new"))}>
            <PlusIcon />
            New meeting from notes
            <CommandShortcut>N</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/my-tasks"))}>
            <CheckCircle2Icon />
            Go to My tasks
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/"))}>
            <LayoutGridIcon />
            Go to All tasks
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/meetings"))}>
            <CalendarDaysIcon />
            Go to Meetings
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/people"))}>
            <UsersIcon />
            Go to People
          </CommandItem>
          <CommandItem onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}>
            <MoonIcon />
            Toggle dark mode
          </CommandItem>
        </CommandGroup>
        {ws && ws.tasks.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tasks">
              {ws.tasks.map((t) => (
                <CommandItem
                  key={t.id}
                  value={`${t.title} ${t.owner ?? "unassigned"} ${t.id}`}
                  onSelect={() => run(() => openTask(t.id))}
                >
                  <StatusIcon status={t.status} />
                  <span className="truncate">{t.title}</span>
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                    {t.owner?.split(" ")[0] ?? "Unassigned"}
                    <PersonAvatar name={t.owner} size="xs" />
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        {ws && ws.meetings.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Meetings">
              {ws.meetings.map((m) => (
                <CommandItem
                  key={m.id}
                  value={`${m.title} meeting ${m.id}`}
                  onSelect={() => run(() => router.push(`/meetings/${m.id}`))}
                >
                  <CalendarDaysIcon />
                  <span className="truncate">{m.title}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{formatDate(m.meeting_date)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}

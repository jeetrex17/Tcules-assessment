"use client";

import {
  CheckCircle2Icon,
  ChevronsUpDownIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MoonIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Kbd } from "@/components/common/page";
import { PersonAvatar } from "@/components/common/person-avatar";
import { ProgressRing } from "@/components/common/progress-ring";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/dates";
import { meetingProgress, workspaceStats } from "@/lib/selectors";
import { resetDemoWorkspace, useWorkspace } from "@/lib/store";
import { setCommandOpen, setShortcutsOpen } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/my-tasks", label: "My tasks", icon: CheckCircle2Icon, count: "mine" },
  { href: "/", label: "All tasks", icon: LayoutGridIcon, count: "open" },
] as const;

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const ws = useWorkspace();
  const { resolvedTheme, setTheme } = useTheme();

  const stats = ws ? workspaceStats(ws.tasks) : null;
  const mine = ws ? ws.tasks.filter((t) => t.owner === ws.currentUser && t.status !== "done").length : 0;
  const counts = { mine, open: stats?.open ?? 0, unassigned: stats?.unassigned ?? 0 };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex h-full flex-col gap-1 bg-sidebar text-sidebar-foreground">
      {/* Workspace header */}
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <ListChecksIcon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-semibold text-foreground">Actionly</div>
          <div className="truncate text-[11px] text-muted-foreground">Acme Product · Demo</div>
        </div>
      </div>

      <div className="flex gap-1.5 px-3 pb-2">
        <Button asChild size="sm" className="flex-1 justify-start">
          <Link href="/new" onClick={onNavigate}>
            <PlusIcon data-icon="inline-start" />
            New meeting
            <Kbd className="ml-auto border-white/20 bg-white/15 text-primary-foreground/80">N</Kbd>
          </Link>
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Search (⌘K)"
          title="Search  ⌘K"
          onClick={() => setCommandOpen(true)}
          className="bg-background"
        >
          <SearchIcon />
        </Button>
      </div>

      <nav className="space-y-0.5 px-2" aria-label="Main">
        {NAV.map((item) => {
          const active = isActive(item.href);
          const count = item.count ? counts[item.count] : null;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} aria-hidden />
              {item.label}
              {ws && count ? (
                <span
                  className={cn(
                    "ml-auto rounded px-1.5 text-[11px] tabular-nums",
                    "text-muted-foreground",
                  )}
                  
                >
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Recent meetings */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 pb-1">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Recent meetings</span>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
          {!ws &&
            [0, 1, 2].map((i) => <Skeleton key={i} className="mx-2 my-1.5 h-5 w-[85%]" />)}
          {ws?.meetings.slice(0, 8).map((m) => {
            const p = meetingProgress(ws.tasks, m.id);
            const href = `/meetings/${m.id}`;
            const active = pathname === href;
            return (
              <Link
                key={m.id}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60",
                )}
                title={`${m.title} · ${p.done}/${p.total} done`}
              >
                <ProgressRing value={p.ratio} label={`${p.done} of ${p.total} tasks done`} />
                <span className="min-w-0 flex-1 truncate">{m.title}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                  {formatDate(m.meeting_date).replace(/^\w+, /, "")}
                </span>
              </Link>
            );
          })}
          {ws && ws.meetings.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">No meetings yet.</p>
          )}
        </div>
      </div>

      {/* Demo user */}
      <div className="border-t border-sidebar-border p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2.5 rounded-md p-1.5 text-left outline-none hover:bg-sidebar-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50">
              <PersonAvatar name={ws?.currentUser ?? "Priya Shah"} size="md" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[13px] font-medium text-foreground">{ws?.currentUser ?? "Priya Shah"}</div>
                <div className="truncate text-[11px] text-muted-foreground">Demo account · no sign-in needed</div>
              </div>
              <ChevronsUpDownIcon className="size-4 text-muted-foreground" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-60">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              Signed in to the demo workspace as Priya Shah (PM). Data is stored in this browser.
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
              Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setShortcutsOpen(true)}>
              <span className="grid size-4 place-items-center text-xs">?</span>
              Keyboard shortcuts
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                resetDemoWorkspace();
                toast.success("Demo workspace reset", { description: "Sample meetings and tasks restored." });
              }}
            >
              <RotateCcwIcon />
              Reset demo data
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

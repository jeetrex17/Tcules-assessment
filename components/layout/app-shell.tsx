"use client";

import { ListChecksIcon, MenuIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { MeetingRecorder } from "@/components/recorder/meeting-recorder";
import { TaskSheet } from "@/components/tasks/task-sheet";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { setCommandOpen } from "@/lib/ui-store";
import { CommandMenu } from "./command-menu";
import { GlobalShortcuts } from "./global-shortcuts";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-sidebar-border lg:block">
        <Suspense fallback={<div className="h-full bg-sidebar" />}>
          <Sidebar />
        </Suspense>
      </aside>

      {/* Mobile nav */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main navigation and recent meetings</SheetDescription>
          <Suspense fallback={null}>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </Suspense>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <MenuIcon />
          </Button>
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
              <ListChecksIcon className="size-3.5" aria-hidden />
            </span>
            Actionly
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            aria-label="Search"
            onClick={() => setCommandOpen(true)}
          >
            <SearchIcon />
          </Button>
        </header>

        <main id="main" className="flex min-w-0 flex-1 flex-col">
          {children}
        </main>
      </div>

      <TaskSheet />
      <CommandMenu />
      <GlobalShortcuts />
      <MeetingRecorder />
    </div>
  );
}

import { ListChecksIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ListChecksIcon className="size-4" />
          </span>
          <span className="hidden sm:inline">Meeting Action Tracker</span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <Button asChild>
            <Link href="/new">
              <PlusIcon data-icon="inline-start" />
              New meeting
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

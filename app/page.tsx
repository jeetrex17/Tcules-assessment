import { ArrowRightIcon, ClipboardListIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

// Phase 4 (AGENTS.md §8) replaces this with the task board.
export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">All tasks</h1>
        <p className="text-sm text-muted-foreground">
          Every action item from your meetings, with owners and deadlines.
        </p>
      </div>

      <EmptyState
        icon={ClipboardListIcon}
        title="No meetings yet"
        description="Paste your meeting notes and we'll pull out the tasks, owners and deadlines for you to review."
        actions={
          <>
            <Button asChild>
              <Link href="/new">
                Paste your first notes
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/new?sample=1">
                <SparklesIcon data-icon="inline-start" />
                Try sample notes
              </Link>
            </Button>
          </>
        }
      />
    </div>
  );
}

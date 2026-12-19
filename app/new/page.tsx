import { FileTextIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";

// Phase 3 (AGENTS.md §8) replaces this with paste → extract → review.
export default function NewMeetingPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <EmptyState
        icon={FileTextIcon}
        title="New meeting"
        description="The paste, extract and review flow is built next. POST /api/extract already works."
      />
    </div>
  );
}

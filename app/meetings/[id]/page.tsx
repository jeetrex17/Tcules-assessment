"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { MeetingView } from "@/components/meetings/meeting-view";
import { PageSkeleton } from "@/components/common/page";

function Inner() {
  const { id } = useParams<{ id: string }>();
  return <MeetingView id={id} />;
}

export default function MeetingPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" />}>
      <Inner />
    </Suspense>
  );
}

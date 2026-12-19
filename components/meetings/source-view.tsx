"use client";

import { useEffect, useRef } from "react";
import { PersonAvatar } from "@/components/common/person-avatar";
import { segmentByQuotes } from "@/lib/highlight";
import { parseTranscript } from "@/lib/transcript";
import type { TranscriptSegment } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  transcript?: TranscriptSegment[] | null;
  /** Quotes to mark (one per task/decision). */
  quotes: (string | null)[];
  /** Index into `quotes` that is currently focused/hovered. */
  activeIndex: number | null;
  onQuoteHover?: (index: number | null) => void;
  className?: string;
};

function Highlighted({
  text,
  quotes,
  activeIndex,
  onQuoteHover,
}: Pick<Props, "text" | "quotes" | "activeIndex" | "onQuoteHover">) {
  return (
    <>
      {segmentByQuotes(text, quotes).map((seg, i) =>
        seg.quoteIndex === null ? (
          <span key={i}>{seg.text}</span>
        ) : (
          <mark
            key={i}
            data-quote={seg.quoteIndex}
            onMouseEnter={() => onQuoteHover?.(seg.quoteIndex)}
            onMouseLeave={() => onQuoteHover?.(null)}
            className={cn(
              "rounded-[3px] px-0.5 text-inherit transition-colors duration-200",
              seg.quoteIndex === activeIndex
                ? "bg-highlight ring-2 ring-highlight"
                : "bg-highlight/35 decoration-highlight underline-offset-4",
            )}
          >
            {seg.text}
          </mark>
        ),
      )}
    </>
  );
}

/**
 * Shows the meeting source (speaker transcript or free-form notes) with the
 * evidence for each task marked. The active quote is scrolled into view.
 */
export function SourceView({ text, transcript, quotes, activeIndex, onQuoteHover, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const segments = transcript ?? parseTranscript(text);

  useEffect(() => {
    if (activeIndex === null) return;
    const el = ref.current?.querySelector<HTMLElement>(`[data-quote="${activeIndex}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex]);

  return (
    <div ref={ref} className={cn("scrollbar-thin overflow-y-auto", className)}>
      {segments ? (
        <ol className="space-y-3">
          {segments.map((s) => (
            <li key={s.id} className="flex gap-2.5">
              <PersonAvatar name={s.speaker} size="sm" className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold">{s.speaker}</span>
                  {s.time && <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{s.time}</span>}
                </div>
                <p className="text-[13px] leading-relaxed text-foreground/90">
                  <Highlighted text={s.text} quotes={quotes} activeIndex={activeIndex} onQuoteHover={onQuoteHover} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-foreground/90">
          <Highlighted text={text} quotes={quotes} activeIndex={activeIndex} onQuoteHover={onQuoteHover} />
        </p>
      )}
    </div>
  );
}

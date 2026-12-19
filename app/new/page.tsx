"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { PageContainer, PageHeader } from "@/components/common/page";
import { CapturePanel } from "@/components/extract/capture-panel";
import { AiSummaryCard, TranscriptHeader } from "@/components/meetings/ai-summary";
import { SourceView } from "@/components/meetings/source-view";
import { DeadlinePicker, OwnerPicker, PrioritySelect } from "@/components/tasks/task-fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { todayIso } from "@/lib/dates";
import { PENDING_TRANSCRIPT_KEY } from "@/components/recorder/meeting-recorder";
import { listPeople } from "@/lib/selectors";
import { createMeeting, useWorkspace } from "@/lib/store";
import { type ApiResult, type ExtractedTask, type ExtractionResponse } from "@/lib/types";

type Row = ExtractedTask & { keep: boolean };

const STATUS_LINES = ["Reading notes…", "Finding action items…", "Assigning owners…", "Resolving deadlines…", "Collecting decisions…"];

function NewMeetingForm() {
  const router = useRouter();
  const ws = useWorkspace();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [fromRecorder, setFromRecorder] = useState<string | null>(null);
  // Pick up a transcript handed over by the floating recorder.
  useEffect(() => {
    const pendingText = sessionStorage.getItem(PENDING_TRANSCRIPT_KEY);
    if (!pendingText) return;
    sessionStorage.removeItem(PENDING_TRANSCRIPT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser-only storage
    setNotes(pendingText);
    setFromRecorder(pendingText);
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractionResponse | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStatusIdx((i) => (i + 1) % STATUS_LINES.length), 1200);
    return () => clearInterval(t);
  }, [loading]);

  const people = useMemo(() => {
    const base = ws ? listPeople(ws) : [];
    return [...new Set([...base, ...rows.map((r) => r.owner).filter((o): o is string => !!o)])];
  }, [ws, rows]);

  const extract = async (text: string = notes) => {
    setError(null);
    setStatusIdx(0);
    setLoading(true);
    abort.current = new AbortController();
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: text, meetingDate: date, title: title || undefined }),
        signal: abort.current.signal,
      });
      const json = (await res.json()) as ApiResult<ExtractionResponse>;
      if ("error" in json) throw new Error(json.error);
      setResult(json.data);
      setRows(json.data.tasks.map((t) => ({ ...t, keep: true })));
      if (!title) setTitle(json.data.suggested_title);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Extraction failed.");
    } finally {
      setLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- run once per transcript handed over by the recorder */
  useEffect(() => {
    if (fromRecorder && fromRecorder.trim().length >= 20) void extract(fromRecorder);
  }, [fromRecorder]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  const update = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  const save = () => {
    if (!result) return;
    const kept = rows.filter((r) => r.keep && r.title.trim());
    const id = createMeeting({
      title: title.trim() || result.suggested_title,
      meeting_date: date,
      raw_notes: notes,
      summary: result.summary,
      tasks: kept.map((r) => ({ title: r.title, description: r.description, owner: r.owner, deadline: r.deadline, deadline_text: r.deadline_text, priority: r.priority, source_quote: r.source_quote })),
      decisions: result.decisions,
    });
    toast.success(`Added ${kept.length} tasks from ${title || result.suggested_title}`);
    router.push(`/meetings/${id}`);
  };

  const kept = rows.filter((r) => r.keep).length;
  const missingOwner = rows.filter((r) => r.keep && !r.owner).length;
  const missingDeadline = rows.filter((r) => r.keep && !r.deadline).length;

  return (
    <PageContainer className="space-y-5">
      <PageHeader
        title={result ? "Review action items" : "New meeting"}
        description={
          result
            ? "Nothing is on the board yet. Edit, uncheck or add tasks, then save."
            : "Record the meeting or paste what was said. You review everything before it reaches the board."
        }
      />

      {!result ? (
        <CapturePanel
          title={title}
          setTitle={setTitle}
          date={date}
          setDate={setDate}
          notes={notes}
          setNotes={setNotes}
          loading={loading}
          error={error}
          statusLine={STATUS_LINES[statusIdx]}
          onExtract={() => extract()}
          onCancel={() => abort.current?.abort()}
        />
      ) : (
        <div className="space-y-4">
          <AiSummaryCard
            summary={result.summary}
            label={result.mode === "ai" ? "AI-generated · Groq" : "Offline rules, no AI"}
          />

          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <section className="rounded-xl border bg-card p-3">
              <TranscriptHeader isTranscript={/^\s*\[?\d{1,2}:\d{2}/.test(notes)} hint="Hover a task to highlight the lines it came from." />
              <SourceView text={notes} quotes={rows.map((r) => r.source_quote)} activeIndex={active} onQuoteHover={setActive} className="max-h-[60vh]" />
            </section>

            <section className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">
                  Action items <span className="text-muted-foreground tabular-nums">{rows.length}</span>
                </h2>
                {missingOwner > 0 && (
                  <span className="rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning tabular-nums">{missingOwner} unassigned</span>
                )}
                {missingDeadline > 0 && (
                  <span className="rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning tabular-nums">{missingDeadline} without deadline</span>
                )}
              </div>
              {rows.length === 0 && (
                <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No action items found. Add one manually below.</p>
              )}
              {rows.map((r, i) => (
                <div
                  key={i}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  className={`rounded-xl border bg-card p-2.5 transition-[opacity,box-shadow] ${r.keep ? "" : "opacity-50"} ${active === i ? "ring-2 ring-highlight" : "hover:shadow-sm"} ${r.keep && (!r.owner || !r.deadline) ? "border-l-2 border-l-warning" : ""}`}
                >
                  <div className="flex items-start gap-2">
                    <Checkbox checked={r.keep} onCheckedChange={(v) => update(i, { keep: v === true })} aria-label="Keep this task" className="mt-2" />
                    <Input value={r.title} onChange={(e) => update(i, { title: e.target.value })} aria-label="Task title" className="h-8 border-transparent px-1.5 font-medium shadow-none hover:border-input" />
                    <Button size="icon-sm" variant="ghost" aria-label="Remove task" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                      <Trash2Icon />
                    </Button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 pl-6">
                    <OwnerPicker value={r.owner} people={people} onChange={(owner) => update(i, { owner })} />
                    <DeadlinePicker value={r.deadline} onChange={(deadline) => update(i, { deadline })} />
                    <PrioritySelect value={r.priority} onChange={(priority) => update(i, { priority })} />
                    {r.deadline_text && <span className="text-xs text-muted-foreground">&ldquo;{r.deadline_text}&rdquo;</span>}
                  </div>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRows((rs) => [...rs, { title: "", description: null, owner: null, deadline: null, deadline_text: null, priority: "medium", source_quote: null, keep: true }])}
              >
                <PlusIcon data-icon="inline-start" /> Add task
              </Button>

              {result.decisions.length > 0 && (
                <div className="rounded-xl border bg-card p-3">
                  <h3 className="mb-1.5 text-xs font-semibold text-muted-foreground">Decisions</h3>
                  <ul className="list-disc space-y-1 pl-4 text-sm">
                    {result.decisions.map((d, i) => (
                      <li key={i}>{d.text}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>

          <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-background/90 py-3 backdrop-blur">
            <Button variant="ghost" onClick={() => setResult(null)}>
              Back to notes
            </Button>
            <Button onClick={save} disabled={kept === 0 || (!title.trim() && !result.suggested_title)}>
              Add {kept} task{kept === 1 ? "" : "s"} to board
            </Button>
          </div>
        </div>
      )}
    </PageContainer>
  );
}

export default function NewMeetingPage() {
  return (
    <Suspense fallback={null}>
      <NewMeetingForm />
    </Suspense>
  );
}

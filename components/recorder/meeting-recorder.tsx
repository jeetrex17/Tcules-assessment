"use client";

import { Loader2Icon, MicIcon, MinusIcon, MonitorSpeakerIcon, SparklesIcon, SquareIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PersonAvatar } from "@/components/common/person-avatar";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Short standalone segments keep Whisper output close to real time. */
const SEGMENT_MS = 6_000;
const OTHERS = "Participants";
export const PENDING_TRANSCRIPT_KEY = "actionly:pending-transcript";
export const START_RECORDING_EVENT = "actionly:start-recording";

type Line = { id: string; speaker: string; t: number; text: string };
type Status = "idle" | "recording" | "stopped";
type Levels = { sys: number; mic: number };

// Minimal typing for the (Chromium) Web Speech API, used for instant mic captions.
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

// Whisper tends to "hear" these in silence.
const HALLUCINATIONS = /^(thank you\.?|thanks for watching\.?|you|\.+|bye\.?|subtitles by.*)$/i;

function clock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

function Meter({ level, label, icon: Icon, on }: { level: number; label: string; icon: typeof MicIcon; on: boolean }) {
  const bars = [0.5, 0.8, 1, 0.75, 0.55, 0.9, 0.65];
  return (
    <div className={cn("flex flex-1 items-center gap-2 rounded-lg border bg-background px-2 py-1.5", !on && "opacity-40")}>
      <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="ml-auto flex h-4 items-center gap-0.5" aria-hidden>
        {bars.map((b, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full bg-primary transition-[height] duration-100"
            style={{ height: `${Math.max(15, Math.min(100, level * b * 260))}%` }}
          />
        ))}
      </span>
    </div>
  );
}

export function MeetingRecorder() {
  const router = useRouter();
  const me = useWorkspace()?.currentUser ?? "Me";
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [pending, setPending] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [sources, setSources] = useState({ sys: false, mic: false });
  const [levels, setLevels] = useState<Levels>({ sys: 0, mic: 0 });
  const [live, setLive] = useState("");
  const active = useRef(false);
  const t0 = useRef(0);
  const streams = useRef<MediaStream[]>([]);
  const recorders = useRef<MediaRecorder[]>([]);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const recognition = useRef<Recognition | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "recording") return;
    const id = setInterval(() => setElapsed((Date.now() - t0.current) / 1000), 1000);
    return () => clearInterval(id);
  }, [status]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [lines.length, live, pending]);

  const send = async (blob: Blob, speaker: string, t: number) => {
    setPending((n) => n + 1);
    try {
      const fd = new FormData();
      fd.append("file", blob, "segment.webm");
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      const json = (await res.json()) as { data?: { text: string }; error?: string };
      if (json.error) throw new Error(json.error);
      const text = json.data?.text.trim() ?? "";
      if (text && !HALLUCINATIONS.test(text)) {
        setLines((ls) => [...ls, { id: crypto.randomUUID(), speaker, t, text }].sort((a, b) => a.t - b.t));
        if (speaker !== OTHERS) setLive("");
      }
    } catch (e) {
      toast.error((e as Error).message || "A segment failed to transcribe.");
    } finally {
      setPending((n) => n - 1);
    }
  };

  const loop = (stream: MediaStream, speaker: string) => {
    const record = () => {
      if (!active.current) return;
      const segStart = (Date.now() - t0.current) / 1000;
      const rec = new MediaRecorder(stream, { mimeType: "audio/webm" });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        if (blob.size > 3000) void send(blob, speaker, segStart);
        record();
      };
      rec.start();
      recorders.current.push(rec);
      setTimeout(() => rec.state !== "inactive" && rec.stop(), SEGMENT_MS);
    };
    record();
  };

  const watchLevels = (sys: MediaStream | null, mic: MediaStream | null) => {
    const ctx = new AudioContext();
    audioCtx.current = ctx;
    const analyser = (s: MediaStream | null) => {
      if (!s) return null;
      const a = ctx.createAnalyser();
      a.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(a);
      return a;
    };
    const aSys = analyser(sys);
    const aMic = analyser(mic);
    const buf = new Uint8Array(512);
    const rms = (a: AnalyserNode | null) => {
      if (!a) return 0;
      a.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      return Math.sqrt(sum / buf.length);
    };
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 90) {
        setLevels({ sys: rms(aSys), mic: rms(aMic) });
        last = now;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const startCaptions = () => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const r = new Ctor();
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let text = "";
        for (let i = e.resultIndex; i < e.results.length; i++) text += e.results[i][0].transcript;
        setLive(text.trim());
      };
      r.onerror = () => {
        recognition.current = null; // unsupported (e.g. Brave): Whisper lines still arrive
      };
      r.onend = () => active.current && recognition.current && r.start();
      r.start();
      recognition.current = r;
    } catch {
      recognition.current = null;
    }
  };

  const stop = () => {
    active.current = false;
    recorders.current.forEach((r) => r.state !== "inactive" && r.stop());
    recorders.current = [];
    streams.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streams.current = [];
    cancelAnimationFrame(raf.current);
    void audioCtx.current?.close();
    audioCtx.current = null;
    const r = recognition.current;
    recognition.current = null;
    r?.stop();
    setLive("");
    setLevels({ sys: 0, mic: 0 });
    setStatus("stopped");
  };

  const start = async () => {
    if (status === "recording") {
      setOpen(true);
      return;
    }
    let display: MediaStream | null = null;
    try {
      display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch {
      /* user may skip tab audio and record the mic only */
    }
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } }).catch(() => null);
    const sysAudio = display?.getAudioTracks() ?? [];
    if (!mic && sysAudio.length === 0) {
      display?.getTracks().forEach((t) => t.stop());
      toast.error("No audio. Share a tab with “Share tab audio” on, or allow the microphone.");
      return;
    }
    setLines([]);
    setElapsed(0);
    t0.current = Date.now();
    active.current = true;
    const sysStream = sysAudio.length ? new MediaStream(sysAudio) : null;
    setSources({ sys: !!sysStream, mic: !!mic });
    if (display) {
      streams.current.push(display);
      display.getVideoTracks()[0]?.addEventListener("ended", stop);
    }
    if (sysStream) loop(sysStream, OTHERS);
    else if (display) toast.warning("No tab audio shared, so only your mic is recorded.");
    if (mic) {
      streams.current.push(mic);
      loop(mic, me);
      startCaptions();
    }
    watchLevels(sysStream, mic);
    setStatus("recording");
    setOpen(true);
  };

  // Lets other UI (the New meeting page) start a recording within the same click.
  useEffect(() => {
    const onStart = () => void start();
    window.addEventListener(START_RECORDING_EVENT, onStart);
    return () => window.removeEventListener(START_RECORDING_EVENT, onStart);
  });

  const extract = () => {
    const text = lines.map((l) => `[${clock(l.t)}] ${l.speaker}: ${l.text}`).join("\n");
    sessionStorage.setItem(PENDING_TRANSCRIPT_KEY, text);
    setStatus("idle");
    setOpen(false);
    setLines([]);
    router.push("/new?from=recorder");
  };

  const discard = () => {
    setLines([]);
    setStatus("idle");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => void start()}
        className={cn(
          "fixed right-4 bottom-4 z-40 inline-flex h-11 items-center gap-2 rounded-full border bg-card pr-4 pl-3 text-sm font-medium shadow-lg outline-none transition hover:-translate-y-px hover:shadow-xl focus-visible:ring-3 focus-visible:ring-ring/50",
          status === "recording" && "border-danger/40",
        )}
      >
        {status === "recording" ? (
          <>
            <span className="relative grid size-6 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-danger/30 motion-reduce:hidden" />
              <span className="size-2.5 rounded-full bg-danger" />
            </span>
            <span className="tabular-nums">{clock(elapsed).slice(3)}</span>
            <span className="text-muted-foreground">· {lines.length} lines</span>
          </>
        ) : (
          <>
            <span className="grid size-6 place-items-center rounded-full bg-danger-soft text-danger">
              <MicIcon className="size-3.5" aria-hidden />
            </span>
            {status === "stopped" ? "Recording ready" : "Record meeting"}
          </>
        )}
      </button>
    );
  }

  const recording = status === "recording";

  return (
    <section
      aria-label="Meeting recorder"
      className="fixed right-4 bottom-4 z-40 flex max-h-[min(640px,80vh)] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl animate-in fade-in-0 slide-in-from-bottom-2"
    >
      <header className="space-y-2.5 border-b px-4 pt-3.5 pb-3">
        <div className="flex items-center gap-3">
          <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-danger-soft">
            {recording && <span className="absolute inset-0 animate-ping rounded-full bg-danger/25 motion-reduce:hidden" />}
            {recording ? <span className="size-2.5 rounded-full bg-danger" /> : <MicIcon className="size-4 text-danger" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{recording ? "Listening to your meeting" : "Recording finished"}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {clock(elapsed)} · {lines.length} lines
              {pending > 0 && " · transcribing…"}
            </p>
          </div>
          <Button size="icon-sm" variant="ghost" aria-label="Minimise recorder" onClick={() => setOpen(false)}>
            <MinusIcon />
          </Button>
        </div>
        {recording && (
          <div className="flex gap-2">
            <Meter level={levels.sys} label="Meeting" icon={MonitorSpeakerIcon} on={sources.sys} />
            <Meter level={levels.mic} label="You" icon={MicIcon} on={sources.mic} />
          </div>
        )}
      </header>

      <div ref={listRef} className="scrollbar-thin min-h-40 flex-1 space-y-3.5 overflow-y-auto px-4 py-3" aria-live="polite">
        {lines.length === 0 && !live && pending === 0 && (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <MicIcon className="size-5 text-muted-foreground" aria-hidden />
            <p className="text-xs text-muted-foreground">
              {recording ? "Start talking. Lines appear every few seconds." : "Nothing was transcribed."}
            </p>
          </div>
        )}
        {lines.map((l) => (
          <div key={l.id} className="flex gap-2.5 animate-in fade-in-0 slide-in-from-bottom-1">
            <PersonAvatar name={l.speaker} size="sm" className="mt-0.5" />
            <div className="min-w-0">
              <p className="flex items-baseline gap-2 text-xs">
                <span className={cn("font-semibold", l.speaker === me ? "text-primary" : "text-warning")}>
                  {l.speaker === me ? `${me} (You)` : l.speaker}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">{clock(l.t)}</span>
              </p>
              <p className={cn("mt-0.5 text-[13px] leading-relaxed", l.speaker === me && "rounded-lg bg-primary/10 px-2 py-1")}>{l.text}</p>
            </div>
          </div>
        ))}
        {recording && live && (
          <div className="flex gap-2.5">
            <PersonAvatar name={me} size="sm" className="mt-0.5 opacity-60" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">
                {me} (You) <span className="ml-1 rounded bg-danger-soft px-1 text-[10px] font-medium text-danger">LIVE</span>
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground italic">{live}…</p>
            </div>
          </div>
        )}
        {pending > 0 && (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Loader2Icon className="size-3 animate-spin" aria-hidden /> Transcribing the last few seconds…
          </div>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t bg-surface/60 px-3 py-2.5">
        {recording ? (
          <>
            <p className="text-[11px] text-muted-foreground">Use headphones to avoid echo.</p>
            <Button variant="destructive" size="sm" onClick={stop} className="ml-auto">
              <SquareIcon data-icon="inline-start" /> Stop
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={discard}>
              <Trash2Icon data-icon="inline-start" /> Discard
            </Button>
            <Button size="sm" className="ml-auto" disabled={pending > 0 || lines.length === 0} onClick={extract}>
              {pending > 0 ? <Loader2Icon className="animate-spin" data-icon="inline-start" /> : <SparklesIcon data-icon="inline-start" />}
              Extract tasks
            </Button>
          </>
        )}
      </footer>
    </section>
  );
}

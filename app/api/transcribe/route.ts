import "server-only";
import { NextResponse } from "next/server";

const MAX_BYTES = 20 * 1024 * 1024;

/** Transcribes one short audio segment with Groq Whisper. Audio is never logged or stored. */
export async function POST(req: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return NextResponse.json({ error: "Add GROQ_API_KEY to enable transcription." }, { status: 503 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return NextResponse.json({ error: "No audio received." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Audio segment too large." }, { status: 413 });

  const body = new FormData();
  body.append("file", file, file instanceof File && file.name ? file.name : "segment.webm");
  body.append("model", process.env.GROQ_STT_MODEL ?? "whisper-large-v3-turbo");
  body.append("response_format", "json");
  body.append("temperature", "0");

  try {
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.error("[transcribe] groq status", res.status);
      return NextResponse.json({ error: "Transcription service failed. Recording continues." }, { status: 502 });
    }
    const json = (await res.json()) as { text?: string };
    return NextResponse.json({ data: { text: (json.text ?? "").trim() } });
  } catch {
    return NextResponse.json({ error: "Transcription timed out." }, { status: 502 });
  }
}

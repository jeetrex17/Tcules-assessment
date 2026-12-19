import type { TranscriptSegment } from "./types";

/**
 * Parses speaker-labelled transcripts such as:
 *   [00:01:12] Priya: Let's start with checkout.
 *   Arjun Mehta: I'll take the feature flag.
 * Lines without a speaker are appended to the previous segment.
 * Returns null when the text doesn't look like a transcript.
 */
const LINE = /^\s*(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–]?\s*)?([A-Z][\p{L}.'-]*(?:\s[A-Z][\p{L}.'-]*){0,2})\s*:\s+(.+)$/u;

export function parseTranscript(text: string): TranscriptSegment[] | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;

  const segments: TranscriptSegment[] = [];
  let labelled = 0;

  for (const line of lines) {
    const match = LINE.exec(line);
    if (match) {
      labelled += 1;
      segments.push({
        id: `seg-${segments.length + 1}`,
        time: match[1] ?? null,
        speaker: match[2].trim(),
        text: match[3].trim(),
      });
    } else if (segments.length) {
      segments[segments.length - 1].text += ` ${line}`;
    }
  }

  const speakers = new Set(segments.map((s) => s.speaker));
  const looksLikeTranscript = labelled >= 2 && labelled / lines.length >= 0.6 && speakers.size >= 2;
  return looksLikeTranscript ? segments : null;
}

export function transcriptSpeakers(segments: TranscriptSegment[]): string[] {
  return [...new Set(segments.map((s) => s.speaker))];
}

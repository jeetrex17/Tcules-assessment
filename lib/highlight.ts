/**
 * Locates a quote inside a larger text, ignoring case and whitespace
 * differences, and returns the [start, end) range in the ORIGINAL text.
 */
export function findQuoteRange(text: string, quote: string | null | undefined): [number, number] | null {
  if (!quote) return null;
  const needle = quote.toLowerCase().replace(/\s+/g, " ").trim();
  if (needle.length < 4) return null;

  // Build a whitespace-collapsed, lower-cased copy with an index map back to `text`.
  let normalized = "";
  const map: number[] = [];
  let prevSpace = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (prevSpace) continue;
      prevSpace = true;
      normalized += " ";
    } else {
      prevSpace = false;
      normalized += ch.toLowerCase();
    }
    map.push(i);
  }

  let at = normalized.indexOf(needle);
  let length = needle.length;
  if (at === -1) {
    // Models sometimes drop trailing punctuation; retry without it.
    const trimmed = needle.replace(/[.!?,;:]+$/, "");
    at = normalized.indexOf(trimmed);
    length = trimmed.length;
  }
  if (at === -1) return null;
  return [map[at], map[at + length - 1] + 1];
}

export type Segment = { text: string; quoteIndex: number | null };

/** Splits text into plain and highlighted segments for a list of quotes (first match wins). */
export function segmentByQuotes(text: string, quotes: (string | null)[]): Segment[] {
  const ranges = quotes
    .map((q, quoteIndex) => {
      const r = findQuoteRange(text, q);
      return r ? { start: r[0], end: r[1], quoteIndex } : null;
    })
    .filter((r): r is { start: number; end: number; quoteIndex: number } => r !== null)
    .sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue; // overlapping: keep the earlier one
    if (r.start > cursor) segments.push({ text: text.slice(cursor, r.start), quoteIndex: null });
    segments.push({ text: text.slice(r.start, r.end), quoteIndex: r.quoteIndex });
    cursor = r.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), quoteIndex: null });
  return segments;
}

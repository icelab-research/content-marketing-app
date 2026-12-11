export function timecode(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** "0:01 to 0:08" */
export function formatRange(span: { start_ms: number; end_ms: number }): string {
  return `${timecode(span.start_ms)} to ${timecode(span.end_ms)}`;
}

/** "2026-12-08" to "Dec 8" */
export function formatDay(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}


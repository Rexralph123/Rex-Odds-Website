export function computeStreak(logs, limit = 8) {
  // logs expected sorted by created_at DESCENDING (most recent first)
  return logs
    .filter((r) => r.result === "WON" || r.result === "LOST") // skip VOID/PENDING
    .slice(0, limit)
    .reverse() // oldest -> newest, reads left to right like WWLWWLWW
    .map((r) => (r.result === "WON" ? "W" : "L"));
}
// Shared display formatting. Pure functions only — safe in server and client
// components.

/** "$120k – $150k" style compensation range, or "Not listed". */
export function formatComp(compMin: number | null, compMax: number | null): string {
  if (!compMin && !compMax) return "Not listed";
  const k = (n: number) => `$${Math.round(n / 1000)}k`;
  if (compMin && compMax && compMin !== compMax) return `${k(compMin)} – ${k(compMax)}`;
  return k(compMin || compMax || 0);
}

/** "Jul 14, 2026" from an ISO datetime or YYYY-MM-DD date; "—" for null. */
export function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d.length <= 10 ? d + "T00:00:00" : d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** URL that serves a generated document through the safe file API. */
export function fileUrl(path: string): string {
  return `/api/files?path=${encodeURIComponent(path)}`;
}

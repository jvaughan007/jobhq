// Pure helpers for the job fetcher (deterministic — no AI, no network here).
// The standalone scout/fetch-jobs.mjs mirrors this logic; this module exists so
// the filtering/normalization is unit-tested.

export type Posting = {
  company: string;
  role: string;
  url: string;
  location?: string | null;
  workMode?: string | null;
  compMin?: number | null;
  compMax?: number | null;
  source: string;
  jdText?: string | null;
  postedAt?: string | null; // ISO date
};

/** True if the posting was posted within `days` of `now`. Missing date → kept. */
export function withinDays(postedAt: string | null | undefined, now: string, days: number): boolean {
  if (!postedAt) return true;
  const t = new Date(postedAt).getTime();
  if (Number.isNaN(t)) return true;
  const cutoff = new Date(now).getTime() - days * 86_400_000;
  return t >= cutoff;
}

/**
 * Title-based relevance: keep a posting only if its ROLE TITLE contains an
 * `includes` term AND no `excludeTitles` term. Matching the title (not the JD
 * body) prevents non-engineering roles whose description merely mentions
 * "AI"/"React" from slipping through.
 */
export function isRelevantRole(role: string, includes: string[], excludes: string[]): boolean {
  const t = (role || "").toLowerCase();
  if (!includes.some((k) => t.includes(k.toLowerCase()))) return false;
  if (excludes.some((k) => t.includes(k.toLowerCase()))) return false;
  return true;
}

/** True if role/jd matches ANY of the query terms (case-insensitive). Empty terms → match all. */
export function matchesAnyQuery(p: { role: string; jdText?: string | null }, terms: string[]): boolean {
  if (!terms.length) return true;
  const hay = `${p.role} ${p.jdText ?? ""}`.toLowerCase();
  return terms.some((t) => hay.includes(t.toLowerCase()));
}

/** Drop postings whose URL we've already seen (in the DB) or that repeat within the batch. */
export function dedupePostings(postings: Posting[], knownUrls: Set<string>): Posting[] {
  const seen = new Set<string>();
  const out: Posting[] = [];
  for (const p of postings) {
    const key = (p.url || `${p.company}|${p.role}`).trim();
    if (!key || knownUrls.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

export function truncateJd(jd: string | null | undefined, max = 8000): string | null {
  if (!jd) return null;
  const clean = jd.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max) + "…" : clean;
}

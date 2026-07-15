export type Stage =
  | "sourced"
  | "qualified"
  | "skip"
  | "applied"
  | "interview"
  | "offer"
  | "rejected"
  | "closed";
export type Priority = "critical" | "high" | "medium" | "low";
export type GhostRisk = "low" | "medium" | "high";

/**
 * The qualify line: roles scoring below this are filed as `skip` — kept in the
 * database only so dedup keeps blocking them, and never surfaced as results.
 * Mirrored in scout/jobhq-add.mjs.
 */
export const QUALIFY_THRESHOLD = 75;

export function deriveStage(score: number | null): Stage {
  if (score == null) return "sourced";
  return score >= QUALIFY_THRESHOLD ? "qualified" : "skip";
}

export function derivePriority(stage: Stage, score: number | null): Priority {
  if (stage === "interview") return "critical";
  if (score == null) return "medium";
  if (score >= 80) return "high";
  if (score >= QUALIFY_THRESHOLD) return "medium";
  return "low";
}

export function matchKey(company: string, role: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  return `${norm(company)}|${norm(role)}`;
}

const RANK: Record<GhostRisk, number> = { low: 0, medium: 1, high: 2 };
const DAY = 86_400_000;

export function computeGhostRisk(input: {
  timesSeen: number;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  floor?: GhostRisk;
}): GhostRisk {
  const { timesSeen, firstSeenAt, lastSeenAt, floor } = input;
  const ageDays =
    firstSeenAt && lastSeenAt
      ? (new Date(lastSeenAt).getTime() - new Date(firstSeenAt).getTime()) / DAY
      : 0;

  let risk: GhostRisk = "low";
  if (timesSeen >= 3 || ageDays > 60) risk = "medium";
  if (timesSeen >= 6 || ageDays > 120) risk = "high";

  if (floor && RANK[floor] > RANK[risk]) return floor;
  return risk;
}

#!/usr/bin/env node
// Standalone scout writer for JobHQ. Inserts/updates one job in jobhq/data/jobs.db
// with the SAME dedupe / repost / ghost-risk logic as the app's src/lib/jobs.ts,
// but with zero Next.js runtime so the Scout (Claude Code) can call it directly.
//
// Usage:
//   node jobhq-add.mjs --json '{"company":"Acme","role":"Frontend Engineer","url":"...","score":78,"likelihood":"medium","rationale":"...","ghostJobRiskFloor":"high"}'
//
// Prints: CREATED <id> [stage] | REPOST <id> (timesSeen=N)

import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JOBHQ = path.resolve(__dirname, "..");
const DB_PATH = process.env.DATABASE_PATH || path.join(JOBHQ, "data", "jobs.db");
// Load better-sqlite3 from the jobhq app's node_modules.
const require = createRequire(path.join(JOBHQ, "package.json"));
const Database = require("better-sqlite3");

// ---- logic mirrored from src/lib/scoring.ts ----
const DAY = 86_400_000;
const RANK = { low: 0, medium: 1, high: 2 };
const QUALIFY_THRESHOLD = 75; // mirrored from src/lib/scoring.ts

function deriveStage(score) {
  if (score == null) return "sourced";
  return score >= QUALIFY_THRESHOLD ? "qualified" : "skip";
}
function derivePriority(stage, score) {
  if (stage === "interview") return "critical";
  if (score == null) return "medium";
  if (score >= 80) return "high";
  if (score >= QUALIFY_THRESHOLD) return "medium";
  return "low";
}
function matchKey(company, role) {
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();
  return `${norm(company)}|${norm(role)}`;
}
function computeGhostRisk({ timesSeen, firstSeenAt, lastSeenAt, floor }) {
  const ageDays =
    firstSeenAt && lastSeenAt
      ? (new Date(lastSeenAt).getTime() - new Date(firstSeenAt).getTime()) / DAY
      : 0;
  let risk = "low";
  if (timesSeen >= 3 || ageDays > 60) risk = "medium";
  if (timesSeen >= 6 || ageDays > 120) risk = "high";
  if (floor && RANK[floor] > RANK[risk]) return floor;
  return risk;
}

function nextId(db, prefix) {
  db.prepare("INSERT OR IGNORE INTO sequences (entity_type, next_val) VALUES (?, 1)").run(prefix);
  const row = db
    .prepare("UPDATE sequences SET next_val = next_val + 1 WHERE entity_type = ? RETURNING next_val - 1 AS val")
    .get(prefix);
  return `${prefix}-${String(row.val).padStart(3, "0")}`;
}

function parseArgs() {
  const i = process.argv.indexOf("--json");
  if (i === -1) { console.error("Missing --json <payload>"); process.exit(2); }
  try { return JSON.parse(process.argv[i + 1]); }
  catch (e) { console.error("Bad JSON: " + e.message); process.exit(2); }
}

const input = parseArgs();
if (!input.company || !input.role) { console.error("company and role are required"); process.exit(2); }

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");
const now = new Date().toISOString();

// Scope the job to a query profile: explicit input.profileId wins, else the
// active profile, else null (the app's ensureDefaultProfile backfills nulls).
const activeProfileId =
  input.profileId || db.prepare("SELECT id FROM profiles WHERE is_active = 1").get()?.id || null;

// find existing: by url, else normalized company+role
let existing = null;
if (input.url) existing = db.prepare("SELECT * FROM jobs WHERE url = ?").get(input.url);
if (!existing) {
  const key = matchKey(input.company, input.role);
  existing = db.prepare("SELECT * FROM jobs").all().find((j) => matchKey(j.company, j.role) === key);
}

if (existing) {
  const history = JSON.parse(existing.repost_history || "[]");
  history.push(now);
  const timesSeen = existing.times_seen + 1;
  const ghost = computeGhostRisk({
    timesSeen,
    firstSeenAt: existing.first_seen_at,
    lastSeenAt: now,
    floor: existing.ghost_job_risk,
  });
  db.prepare(
    "UPDATE jobs SET times_seen=?, last_seen_at=?, repost_history=?, ghost_job_risk=? WHERE id=?"
  ).run(timesSeen, now, JSON.stringify(history), ghost, existing.id);
  console.log(`REPOST ${existing.id} (timesSeen=${timesSeen})`);
  process.exit(0);
}

const score = input.score ?? null;
const stage = deriveStage(score);
const id = nextId(db, "JOB");
const ghost = computeGhostRisk({ timesSeen: 1, firstSeenAt: now, lastSeenAt: now, floor: input.ghostJobRiskFloor });

db.prepare(
  `INSERT INTO jobs (id, company, role, url, location, work_mode, comp_min, comp_max, source,
     score, likelihood, rationale, notes, jd_text, posted_at, stage, priority, first_seen_at, last_seen_at,
     times_seen, repost_history, ghost_job_risk, qualified_at, created_at, profile_id)
   VALUES (@id,@company,@role,@url,@location,@work_mode,@comp_min,@comp_max,@source,
     @score,@likelihood,@rationale,@notes,@jd_text,@posted_at,@stage,@priority,@first_seen_at,@last_seen_at,
     1,'[]',@ghost,@qualified_at,@created_at,@profile_id)`
).run({
  id,
  profile_id: activeProfileId,
  company: input.company,
  role: input.role,
  url: input.url ?? null,
  location: input.location ?? null,
  work_mode: input.workMode ?? null,
  comp_min: input.compMin ?? null,
  comp_max: input.compMax ?? null,
  source: input.source ?? null,
  score,
  likelihood: input.likelihood ?? null,
  rationale: input.rationale ?? null,
  notes: input.notes ?? null,
  jd_text: input.jdText ?? null,
  posted_at: input.postedAt ?? null,
  stage,
  priority: derivePriority(stage, score),
  first_seen_at: now,
  last_seen_at: now,
  ghost,
  qualified_at: stage === "qualified" ? now : null,
  created_at: now,
});

console.log(`CREATED ${id} [${stage}] ${input.company}: ${input.role}${score != null ? ` (score ${score})` : ""}`);

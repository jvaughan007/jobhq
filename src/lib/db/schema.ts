import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  company: text("company").notNull(),
  role: text("role").notNull(),
  url: text("url"),
  location: text("location"),
  workMode: text("work_mode"), // remote | hybrid | onsite
  compMin: integer("comp_min"),
  compMax: integer("comp_max"),
  source: text("source"),
  score: integer("score"),
  likelihood: text("likelihood", { enum: ["high", "medium", "low"] }),
  rationale: text("rationale"),
  stage: text("stage", {
    enum: ["sourced", "qualified", "skip", "applied", "interview", "offer", "rejected", "closed"],
  })
    .notNull()
    .default("sourced"),
  priority: text("priority", { enum: ["critical", "high", "medium", "low"] })
    .notNull()
    .default("medium"),
  contactId: text("contact_id"),
  firstSeenAt: text("first_seen_at"),
  lastSeenAt: text("last_seen_at"),
  timesSeen: integer("times_seen").notNull().default(1),
  repostHistory: text("repost_history").notNull().default("[]"), // JSON array of ISO dates
  ghostJobRisk: text("ghost_job_risk", { enum: ["low", "medium", "high"] })
    .notNull()
    .default("low"),
  firstReplyAt: text("first_reply_at"),
  followUpAt: text("follow_up_at"),
  jdText: text("jd_text"), // full job description captured at fetch time (for tailoring)
  postedAt: text("posted_at"), // when the role was posted, per the source
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  qualifiedAt: text("qualified_at"),
  appliedAt: text("applied_at"),
  closedAt: text("closed_at"),
  notes: text("notes"),
  // Archived rows are hidden from active views but KEPT — preserves history and
  // still blocks the Scout from re-surfacing them (dedup counts archived rows).
  archived: integer("archived").notNull().default(0),
  archivedAt: text("archived_at"),
  // The query profile that sourced this job (per-profile pipelines). Nullable so
  // raw writers keep working; backfilled to the default profile by migration 0006.
  profileId: text("profile_id"),
});

// A Query Profile is a reusable, targeted search identity: a specific résumé,
// skills, career direction, and search criteria. The active profile drives the
// Scout and the default pipeline view. See the query-profiles design doc.
export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(), // PRF-xxx
  name: text("name").notNull(),
  careerDirection: text("career_direction"),
  baseResumePath: text("base_resume_path"),
  skills: text("skills"),
  // JSON: queries, keywordsAny, roleIncludes, excludeTitles, lanes, compMin, locations, remote, scoringNotes
  criteria: text("criteria").notNull().default("{}"),
  isActive: integer("is_active").notNull().default(0),
  archived: integer("archived").notNull().default(0),
  archivedAt: text("archived_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const contacts = sqliteTable("contacts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  company: text("company"),
  role: text("role"),
  linkedin: text("linkedin"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const sequences = sqliteTable("sequences", {
  entityType: text("entity_type").primaryKey(),
  nextVal: integer("next_val").notNull().default(1),
});

export const generationQueue = sqliteTable("generation_queue", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull(),
  type: text("type", { enum: ["resume", "cover", "both"] }).notNull(),
  status: text("status", { enum: ["pending", "processing", "done", "error"] })
    .notNull()
    .default("pending"),
  requestedAt: text("requested_at").notNull().default(sql`(datetime('now'))`),
  completedAt: text("completed_at"),
  outputPaths: text("output_paths").notNull().default("[]"), // JSON array of paths
  error: text("error"),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull(),
  kind: text("kind", { enum: ["resume", "cover", "answers"] }).notNull(),
  path: text("path").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  date: text("date").notNull().unique(), // YYYY-MM-DD
  goal: integer("goal").notNull(),
  completedCount: integer("completed_count").notNull().default(0),
  status: text("status", { enum: ["active", "complete", "abandoned"] })
    .notNull()
    .default("active"),
  startedAt: text("started_at"),
  endedAt: text("ended_at"),
});

export const milestones = sqliteTable("milestones", {
  key: text("key").primaryKey(),
  earnedAt: text("earned_at").notNull(),
});

export const applicationSteps = sqliteTable("application_steps", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull(),
  stepKey: text("step_key").notNull(),
  status: text("status", { enum: ["pending", "done", "skipped"] })
    .notNull()
    .default("pending"),
  completedAt: text("completed_at"),
  notes: text("notes"),
});

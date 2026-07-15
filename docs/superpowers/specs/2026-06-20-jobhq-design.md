# JobHQ — Design Spec

- **Date:** 2026-06-20
- **Status:** Approved (design); pending spec review before implementation planning
- **Author:** JobHQ project
- **Working name:** JobHQ

## 1. Overview

JobHQ is a local, single-user web app that serves as the user's daily job-search
command center. It owns sourcing/scoring data, the per-application workflow,
opportunity tracking, and a guided daily session with light gamification. It is
the polished, non-technical-friendly front end that evolves the Phase 1
source→score→track scripts into a real product.

### Goals
- One place to run the daily job search: review qualified jobs, work each
  application step-by-step, confirm progress.
- Make application volume scale (target 5–10 quality apps/hour) by removing
  friction and focusing effort only on winnable roles.
- Keep the search structured and motivating via an adjustable daily goal,
  streaks, core stats, and milestone badges.
- Hand the expensive, high-judgment work (resume/cover generation) to Claude
  Code on demand, without any metered AI cost.

### Non-goals (v1)
- No consultancy client CRM in this app (stays in the consultancy app). The data
  model should not preclude a future merge, but we do not build it now.
- No live AI calls from the app. No per-token API billing of any kind.
- No multi-user, no hosting, no auth. Local single-user only.
- No auto-submission to job portals (ToS + quality). The app prepares; the user submits.

## 2. Constraints

- **Zero variable cost.** Hard rule. The app itself makes **no model calls at
  all**. The intelligent work — the Scout's lead-reading/scoring and the Worker's
  document generation — runs inside **Claude Code on the user's flat subscription**,
  never a metered, pay-per-token API (no Claude API, no OpenAI, no third-party
  LLM API). "No AI in the app" does not mean "no AI in the system"; see §7.
- **Reliability-first.** The deterministic core must work before the engagement
  layer. Logic that must not break (state machines, streaks) is unit-tested.
- **Local-first.** Runs on the user's machine at `localhost:3200`. SQLite on disk.
- **Sunday-neutral.** The streak treats Sundays as neutral (a configurable rest
  day): a Sunday with no activity does not break a streak and is never required.

## 3. Core principle & architecture

There are three actors, and intelligence lives in only two of them — both
running inside Claude Code (flat subscription), never a metered API. The **app**
is 100% deterministic and makes no model calls: it stores and displays the
answers the Scout already computed and saved. The Scout and Worker do the
thinking; the app is a smart filing cabinet over their results. They all
communicate through the database (and a **queue table** for generation), never a
live API. The full rules-vs-AI split is in §7.

```
  [Scout: Claude Code]        [JobHQ app: no AI]         [Worker: Claude Code]
   reads Gmail alerts   --->   jobs.db (SQLite)    <---   process-queue cmd
   scores, writes jobs         + guided daily UI          generates resume/cover
                               + generation_queue  --->   into applications/<co>/
```

- **Scout** (already built, Phase 1): reads Gmail `Job-Alerts`, scores roles,
  writes `jobs` rows. Retargeted from the taskboard to `jobs.db`.
- **JobHQ app**: deterministic Next.js app. Reads/writes `jobs.db`. Presents the
  pipeline, the job detail, and the guided daily session. Enqueues generation
  requests. Detects generated files and advances state.
- **Worker** (Phase 2b): a Claude Code `process-queue` playbook the user runs with
  one command. Drains `generation_queue`, generates docs, writes `documents`
  rows, marks queue rows done.

### Tech stack
- Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + shadcn/ui (house style).
- SQLite via better-sqlite3 + Drizzle ORM (typed schema + migrations; same as
  a personal LLM application).
- Runs at `localhost:3200`. No auth.

## 4. Data model (`jobs.db`)

All fields are real columns (no score-in-description hacks). Timestamps are ISO
strings (UTC).

### jobs
| column | type | notes |
|---|---|---|
| id | text PK | e.g. `JOB-001` |
| company | text NOT NULL | |
| role | text NOT NULL | |
| url | text | posting link |
| location | text | |
| work_mode | text | remote / hybrid / onsite |
| comp_min, comp_max | integer | nullable |
| source | text | e.g. "LinkedIn alert" |
| score | integer | 0–100, nullable until scored |
| likelihood | text | high / medium / low |
| rationale | text | scorer's 1–2 sentence reasoning |
| stage | text NOT NULL | sourced, qualified, skip, applied, interview, offer, rejected, closed |
| priority | text | critical / high / medium / low (derived from score) |
| contact_id | text FK → contacts | nullable |
| first_seen_at | text | first time the Scout encountered this role |
| last_seen_at | text | most recent time it reappeared in an alert |
| times_seen | integer | how many times surfaced (1 = brand new); incremented on repost |
| repost_history | json | array of ISO dates the role reappeared |
| ghost_job_risk | text | low / medium / high — heuristic flag (see §7.3) |
| first_reply_at | text | set when a reply is received (manual v1) |
| created_at, qualified_at, applied_at, closed_at | text | lifecycle stamps |
| notes | text | |

### contacts
recruiters / hiring managers: `id, name, email, company, role, linkedin, notes, created_at`.

### application_steps
The per-job checklist instance, created when a job becomes `qualified`.
`id, job_id FK, step_key, status (pending|done|skipped), completed_at, notes`.
Step keys, in order: `review_fit, generate_docs, review_docs, fill_application,
submit, set_followup`.

### generation_queue
The Claude Code handoff.
`id, job_id FK, type (resume|cover|both), status (pending|processing|done|error),
requested_at, completed_at, output_paths (json), error`.

### documents
Generated files per job: `id, job_id FK, kind (resume|cover|answers), path,
created_at`.

### sessions
One row per calendar day: `id, date (YYYY-MM-DD), goal, completed_count,
status (active|complete|abandoned), started_at, ended_at`.

### milestones
Earned badges: `id, key, earned_at`. Keys (v1): `first_app, ten_apps,
twenty_five_apps, seven_day_streak, first_interview, first_offer`.

### settings
Single-row key/value or typed row: `daily_goal (default 3)`, plus future prefs.

## 5. Components

### 5.1 Scout integration (retarget)
`add-job.js` is retargeted to insert into `jobs.db.jobs` (deriving stage from
score: ≥65 qualified else skip; setting priority). It now handles **reposts, not
just dedupe**:

- **Match check (rules):** look up an existing job by exact `url`, else by
  normalized `company` + `role`.
- **New role:** insert with `first_seen_at = last_seen_at = now`, `times_seen = 1`,
  then score (AI) and set `ghost_job_risk`.
- **Repost (match found):** do **not** create a card. Increment `times_seen`,
  set `last_seen_at = now`, append the date to `repost_history`, and recompute
  `ghost_job_risk` (§7.3). Re-score only if the JD materially changed.
- **Fuzzy match (AI assist):** when exact/normalized rules are inconclusive (same
  role, different board or slightly different title), the Scout judges whether
  it's the same role before deciding new-vs-repost.

The scout playbook gains the repost/ghost-risk steps; otherwise unchanged. The
existing in-flight application was migrated into `jobs.db` (a one-off script, since removed). The
taskboard reverts to consultancy/dev use; `agent:job-scout` and PRJ-004 are left
dormant (not removed).

### 5.2 App routes
- `/` **Today / Dashboard** — daily goal progress, streak, this-week stats,
  qualified-queue count, `[Start session]`.
- `/session` **Focus mode** — one qualified job at a time (highest score first),
  the step checklist, confirm/advance.
- `/jobs` **Pipeline** — kanban by stage; overview of everything.
- `/jobs/[id]` **Detail** — score, rationale, JD link, contact, documents,
  steps, notes, manual stage controls.
- `/stats` — trends + badges.
- `/settings` — daily goal and prefs.

### 5.3 API routes (Next.js, local, deterministic)
CRUD for jobs / steps / sessions / contacts; enqueue generation; mark step done;
detect documents. No AI calls anywhere.

### 5.4 Worker (Phase 2b)
`process-queue` Claude Code playbook: for each `pending` generation_queue row →
set `processing` → pull JD → run the resume-writer skill + humanized
cover-letter approach → write files to `applications/<company>/` → insert
`documents` rows + `output_paths` → set `done` (or `error` + message).

## 6. Guided daily session (centerpiece)

```
TODAY                              Goal: 3  [adjust]   Streak: 4
[####------] 1 of 3        This week: 7 apps · 2 replies · 1 interview
                              [ Start session ]
─────────────────────────────────────────────────────────────
FOCUS MODE — job 2 of 3 (highest score first)

  Acme Corp — Frontend / AI Engineer         Fit 84
  Remote · $110–140k · linkedin.com/...

  [x] Review fit            (score + rationale + JD)
  [x] Generate docs         -> [Generate] enqueued · run 1 command
  [ ] Review resume + cover (opens the files)
  [ ] Fill application      (opens portal + Simplify)
  [ ] Submit                -> moves job to Applied
  [ ] Set follow-up date

         [ Confirm step ]            [ Skip job ]
```

Flow:
1. Open app → Today shows goal, streak, this-week stats, qualified queue.
2. `[Start session]` creates/opens today's `sessions` row, enters focus mode.
3. Jobs presented one at a time, highest score first.
4. For each job, walk the step checklist; confirm each step to advance.
   - **Generate docs** enqueues a `generation_queue` row and shows the one
     paste-command for Claude Code. When the worker writes `documents`, the app
     polls and auto-completes this step.
   - **Submit** transitions the job to `applied`, sets `applied_at`, and
     increments today's `completed_count`.
5. Reaching the daily goal shows a small celebration and increments the streak.
6. The user can lower the goal or stop anytime; progress is saved.

## 7. The intelligence boundary: rules vs. AI

The system uses AI; the **app** does not. All model work happens inside Claude
Code (Scout + Worker) on the user's flat subscription, runs once, and is **saved to
the database**. The app then only reads saved results, so it needs no model.

### 7.1 Who does what
| Capability | Rules / DB | AI (Claude Code) |
|---|---|---|
| Fetch alert emails | ✅ Gmail fetch (no thinking) | |
| Extract jobs from messy emails | | ✅ Scout reads & parses |
| Validate / score fit | | ✅ Scout, against career profile |
| "Have I seen this?" / surfaced before | ✅ exact lookup by url or company+role | |
| Exact duplicate removal | ✅ same url ⇒ same job | |
| Fuzzy duplicate (same role, diff board/title) | | ✅ Scout judgment |
| Duplicate vs. repost-later | ✅ re-encounter ⇒ tally, not new card | (AI for near-matches) |
| Repost count over weeks/months | ✅ `times_seen` + `repost_history` arithmetic | |
| Ghost-job / data-farming flag | ✅ supplies the evidence (counts, age) | ✅ Scout judges the signals |
| Resume / cover generation | | ✅ Worker (resume-writer skill) |
| Store, display, pipeline, streaks, stats | ✅ all deterministic | |

Rule of thumb: **counting and remembering are rules; reading, judging, and
writing prose are AI.**

### 7.2 Repost tracking (rules)
Once a role is identified as the same one (§5.1), tracking is pure arithmetic:
`times_seen` increments, `repost_history` appends the date, `last_seen_at`
updates. The app surfaces this on the job card ("seen 6× since Apr 2; last
yesterday") so the user sees momentum vs. staleness at a glance.

### 7.3 Ghost-job / data-farming risk (heuristics + AI)
The rules supply evidence; the Scout (AI) renders the verdict as
`ghost_job_risk = low | medium | high`. Heuristic signals:
- **High repost frequency** — reappears every few days (`repost_history` cadence).
- **Long open age** — `first_seen_at` far in the past, still open.
- **High `times_seen`** with no apparent backfill.
- **JD vagueness / "always hiring" / staffing-agency** language (AI reads the text).

This is an honest **probability flag, not proof of intent** — it tells the user to be
skeptical and deprioritize, never to assume bad faith. High-risk roles are
deprioritized in the queue but not hidden.

### 7.4 Generation queue protocol
- App writes `generation_queue` rows with status `pending`. It never executes AI.
- Worker (Claude Code) transitions `pending → processing → done|error`, writes
  `documents` and `output_paths`.
- App polls `generation_queue` + `documents` to reflect status and green the
  `generate_docs` / `review_docs` steps. No live coupling; either side can be
  offline without breaking the other.

## 8. Gamification (light + milestones)

- **Daily goal progress** — `completed_count / goal` for today.
- **Streak** — consecutive days meeting that day's goal. Goal is lowerable so the
  streak stays survivable. **Sundays are neutral**: never required, never break a
  streak.
- **This-week stats** — applications (jobs with `applied_at` this week), replies
  (`first_reply_at` set), interviews (stage reached `interview`). Replies and
  interviews are set manually in v1; Phase 3 inbox watcher automates them.
- **Milestone badges** — `first_app, ten_apps, twenty_five_apps,
  seven_day_streak, first_interview, first_offer`. Computed deterministically and
  stored in `milestones`.

## 9. Testing strategy

Reliability-first, focused on logic that must not break:
- **Vitest unit tests:** job stage transitions; application-step state machine;
  streak computation (including Sunday neutrality and goal-lowering); generation
  queue state machine; milestone awarding; **repost detection (new-vs-repost
  match, `times_seen` increment, `repost_history` append) and `ghost_job_risk`
  heuristic scoring** from fixture data.
- **Seed script** for realistic data (jobs across stages, a few sessions).
- **Playwright** happy-path of the daily session — later, after the core lands.

## 10. Build sequencing

- **Phase 2a — Core:** app skeleton, Drizzle schema + migrations, scout retarget,
  in-flight-application migration, `/jobs` pipeline + `/jobs/[id]` detail. *Tracking works.*
- **Phase 2b — Generation:** `generation_queue` + `process-queue` worker; enqueue
  from detail view; document detection. *One-command resume/cover.*
- **Phase 2c — Experience:** `/` Today dashboard, `/session` guided flow,
  gamification (streak, stats, badges), `/settings`. *The coach.*

Each phase is independently usable and gets its own implementation plan.

## 11. Future / out of scope (noted, not built)
- Phase 3: inbox watcher (Gmail) to auto-advance applied→reply/interview/rejected
  and draft follow-ups.
- Possible later merge of the consultancy CRM into a unified personal HQ.
- Full game layer (XP/levels) if the light version proves motivating.

## 12. Success criteria
- Sourcing/scoring/tracking visible in a clean UI; existing applications migrated.
- A qualified job can go from review → generated docs (via one Claude Code
  command) → submitted → tracked, entirely through the guided session.
- Daily goal, streak (Sunday-aware), this-week stats, and badges work and are
  unit-tested.
- Reposts are detected and counted (not duplicated as new cards), repost history
  is visible on the job card, and ghost-job risk is flagged and used to
  deprioritize — all unit-tested against fixtures.
- The app makes zero model/API calls; all AI runs in Claude Code on the flat
  subscription; no metered/variable cost is incurred.

## 13. Compliance & invocation model

This records how JobHQ stays within Anthropic's terms, verified against official
docs on 2026-06-21. It is a binding design constraint, not advisory.

### What governs our usage
- Claude Code authenticated by **OAuth (the user's Pro/Max subscription)** is governed
  by the **Consumer Terms of Service** and is "designed to support ordinary use of
  Claude Code." Usage counts against the plan's shared limits; it does **not**
  consume metered API credits unless the user explicitly opts in.
  (Sources: [Claude Code legal & compliance](https://code.claude.com/docs/en/legal-and-compliance);
  [Using Claude Code with Pro/Max](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan);
  [Manage costs](https://code.claude.com/docs/en/costs).)
- The governing limit is **"ordinary, individual usage of Claude Code and the
  Agent SDK"** (Claude Code legal page). Anthropic distinguishes OAuth (ordinary
  use) from API-key auth, which is for "developers building products or services
  that interact with Claude's capabilities," and prohibits routing requests
  "through Free, Pro, or Max plan credentials on behalf of their users."

### Binding rules for JobHQ
1. **Default invocation is human-triggered.** The app enqueues work; the user runs
   the Scout / Worker themselves (the queue + one-command model in §5–§7). This keeps
   us squarely within "ordinary use of Claude Code," not a service that routes
   requests through subscription credentials.
2. **The app never calls a model or spawns Claude as an unattended backend.** If
   true hands-off automation is ever wanted (the §11 cron option), that specific
   component must authenticate with an **Anthropic API key (Console, metered,
   Commercial Terms)** — never scheduled OAuth/subscription automation at volume.
   This trades a small metered cost for unambiguous compliance.
3. **Single user, no proxying.** JobHQ serves only its single local user. It must
   never route other people's requests through that user's subscription or become a client offering on
   subscription credentials (that path requires API keys + Commercial Terms).
4. **No auto-submission.** The user submits each application; the app only prepares.
   Mass auto-submit risks "spammy behavior" under the
   [Usage Policy](https://www.anthropic.com/legal/aup) and violates job-board ToS.
5. **ToS-safe sourcing.** Jobs come from the user's own Gmail alerts / official ATS
   APIs, never scraping LinkedIn/Indeed (their ToS, separate from Anthropic's).

### Unconfirmed (would require Anthropic to certify)
The exact volume/cadence at which personal automation stops being "ordinary,"
and whether a personal app programmatically invoking `claude -p` on a schedule
counts as ordinary use vs. a "service." Because these are unsettled, rules 1–2
above deliberately keep us on the conservative side. For certainty, contact
Anthropic (their legal page invites questions about permitted authentication).

# JobHQ — QA & Manual Testing Guide

This document is a complete, repeatable test plan for verifying that JobHQ works
end to end. It's written so a non-technical operator can follow it. Each workflow
has: **Purpose**, **Preconditions**, **Procedure** (numbered), **Expected result**
per step, **Pass/Fail criteria**, **Edge cases**, and **Recovery**.

Work through them top to bottom the first time. After that, the **Smoke test**
(WF-0) is a quick daily/weekly confidence check.

**Conventions:** "Terminal" = the macOS Terminal app, opened in the repo folder
(`cd jobhq`). "App" =
`http://localhost:3200` in your browser. "Claude Code" = a `claude` session opened
in the same folder.

---

## WF-0 — Smoke test (fast confidence check)

**Purpose:** Confirm the app builds, all automated tests pass, and the site loads.

**Preconditions:** Setup completed (WF-1 passed at least once).

**Procedure & expected results:**
1. Terminal: `npm test` → **Expected:** ends with `Test Files … passed`,
   `Tests … passed` and no failures (currently 52 tests).
2. Terminal: `npm run build` → **Expected:** "Compiled successfully" and a route
   list; no red errors.
3. Terminal: `npm run dev`; open `http://localhost:3200` → **Expected:** the
   "Today" screen renders.

**Pass/Fail:** PASS if all three succeed. FAIL if any test fails, the build errors,
or the page doesn't load.

**Edge cases:** Port 3200 busy → see Recovery.

**Recovery:** If tests fail, do not use the app for real data; re-run and read the
first failing test name. If the port is busy: `npm run dev -- --port 3201` and use
that port.

---

## WF-1 — Installation & environment setup

**Purpose:** Get JobHQ installed and the database created.

**Preconditions:** Node 20+, npm, Claude Code, LibreOffice installed (see
`CLAUDE-DEPENDENCIES.md` checklist).

**Procedure & expected results:**
1. `node -v` → **Expected:** v20 or higher.
2. `which soffice` (or `ls "/Applications/LibreOffice.app"`) → **Expected:** a path.
3. `npm install` → **Expected:** finishes with "added N packages", no errors.
4. `npm run db:migrate` → **Expected:** "migrations applied successfully".
5. `npm test` → **Expected:** all tests pass.

**Pass/Fail:** PASS if the database file `data/jobs.db` exists and tests pass.

**Edge cases:** An old database from a previous version → migrations bring it up to
date automatically.

**Recovery:** If `npm install` fails, delete `node_modules` and re-run. If migrate
fails, confirm `data/` exists (`mkdir -p data`) and retry.

---

## WF-2 — Sourcing connectivity (job APIs)

**Purpose:** Confirm the fetcher can reach the job APIs and return postings.

**Preconditions:** `npm install` done; internet access. (No API keys needed for
the no-key sources.)

**Procedure & expected results:**
1. Terminal: `node scout/fetch-jobs.mjs --days 7` → **Expected:** a per-source
   summary on screen (e.g., `RemoteOK: N raw`, `Greenhouse/…: N raw`), a `TOTAL`
   line, and a JSON array of postings. Sources without keys show `SKIPPED` — fine.
2. Confirm at least one source returned raw results and the JSON is non-empty
   (assuming relevant roles exist in the window).

**Pass/Fail:** PASS if at least one source returns results and JSON prints without
a crash. FAIL on a network/parse crash for all sources.

**Edge cases:** All sources `SKIPPED`/0 → widen `searches.json` or check internet.
Adzuna/JSearch only run when their keys are in `.env`.

**Recovery:** If every source fails, check connectivity (`curl https://remoteok.com/api`).
If only keyed sources fail, verify the keys in `.env`.

---

## WF-3 — Sourcing (the Scout: fetch → score → file)

**Purpose:** Verify the Scout fetches fresh postings, scores them, and files them
with the job description retained.

**Preconditions:** App running; WF-2 passed (the fetcher returns postings).

**Procedure & expected results:**
1. In Claude Code: *"Run the job scout using scout/scout-playbook.md."* →
   **Expected:** the Scout runs `fetch-jobs.mjs`, lists roles, scores each, prints
   `CREATED …` / `REPOST …` lines, then a summary.
2. Open `http://localhost:3200/jobs` → **Expected:** new cards appear; fit-scored
   roles ≥ 65 under **Qualified**, < 65 under **Skip**.
3. Click a new card → **Expected:** score, "Why" rationale, link, location.
4. Spot-check the database keeps the JD:
   `sqlite3 data/jobs.db "SELECT company, length(jd_text) FROM jobs ORDER BY created_at DESC LIMIT 3;"`
   → **Expected:** non-zero `jd_text` lengths (so the Worker can tailor).
5. Re-run the Scout → **Expected:** the same roles show as `REPOST` (no duplicate
   cards); "seen 2×" appears on those cards.

**Pass/Fail:** PASS if real roles become correctly-staged cards **with stored JDs**
and a re-run does
not create duplicates. FAIL if 0 roles when alerts exist, or duplicates appear.

**Edge cases:**
- *No fresh postings in the window* → Scout reports 0; this is a data problem,
  not a bug (widen `--days` or the search config).
- *Same role on two boards with slightly different titles* → the Scout should
  recognize it as one; if not, you'll get two cards (acceptable; mark one `skip`).

**Recovery:** If 0 roles: run `node scout/fetch-jobs.mjs --days 7` directly to see
raw counts per source; broaden `scout/searches.json` or add API keys (WF-2).

---

## WF-4 — Pipeline review & manual stage change

**Purpose:** Verify the board displays state and manual stage changes persist.

**Preconditions:** At least one job exists (e.g., added manually, or from
WF-3).

**Procedure & expected results:**
1. Open `/jobs` → **Expected:** a job table with segment filters (All, Qualified,
   Applied, Interviewing, Other) and a stage pill per row.
2. Open a job → in **Change stage**, pick a different stage (e.g.
   **Interviewing**) and click **Save stage change** → **Expected:** the change
   saves; returning to `/jobs` shows the job under the matching segment with the
   new pill.
3. Change it back → **Expected:** it returns to the original stage.

**Pass/Fail:** PASS if stage changes persist across page loads.

**Edge cases:** Moving to `applied` stamps the applied date; moving to
`rejected/closed/offer` stamps a closed date.

**Recovery:** If a change doesn't stick, refresh; if still wrong, the database file
may be locked by another process — stop extra `npm` processes and retry.

---

## WF-5 — Guided application steps

**Purpose:** Verify the coached flow, step checklist, progress, and goal.

**Preconditions:** At least one **Qualified** job exists.

**Procedure & expected results:**
1. Open `/` (Today) → **Expected:** stat cards, the daily goal ring with a
   **Start today's session** button (when no session exists yet), the streak
   badge (when > 0), and quick cards including **Continue application** naming
   the top qualified role. (The goal number itself is adjusted in Settings.)
2. Click **Start session** → **Expected:** a "Session started" toast; you land
   on the top qualified job's detail page (`/jobs/JOB-…`), which shows an
   **Application steps** card with the 6-step checklist.
3. Click **Mark reviewed** on "Review the fit" → **Expected:** the step checks
   off ("Done <date>") and the next step becomes actionable.
4. Continue through the steps (see WF-6 for the generate step, WF-7 for
   follow-up). On **Submit the application**, click **Mark submitted** →
   **Expected:** a "Marked as applied" toast, the job's stage becomes
   **Applied**, and the Today goal ring increments by 1.

**Pass/Fail:** PASS if steps advance, submit increments the goal ring, and the
job moves to Applied.

**Edge cases:** Zero jobs at all → Today shows the "You're all set up" empty
state pointing to Find Jobs. Reaching the goal marks the session complete and
counts toward the streak.

**Recovery:** If a step won't advance, refresh the page; if an error toast
appears, check the `npm run dev` terminal for an error line.

---

## WF-6 — Document generation (the Worker) & openable documents

**Purpose:** Verify generation is queued by the app and produced by the Worker, and
that documents open.

**Preconditions:** A qualified job; LibreOffice installed; the
`resume-writer` skill present.

**Procedure & expected results:**
1. On the job detail page (steps card or Documents card), click
   **Generate documents** → **Expected:** a "Queued — now run the Worker" panel
   appears with a copyable command. *(The app made no AI call.)*
2. In Terminal/Claude Code run: `claude -p "$(cat scripts/process-queue.md)"` →
   **Expected:** the Worker lists the pending job, generates files into
   `applications/<company>/`, prints `DONE …`.
3. Refresh the job detail page → **Expected:** a **Documents** section lists the
   résumé and cover letter as **clickable links**.
4. Click a document link → **Expected:** the file opens/downloads (résumé `.docx`,
   cover letter `.docx`/`.txt`).

**Pass/Fail:** PASS if files are generated, linked, and open with real, tailored,
truthful content.

**Edge cases:**
- *Worker run with empty queue* → prints "queue empty" and stops (safe).
- *Generate clicked twice* → only one pending request (idempotent).
- *PDF step fails* → LibreOffice missing (see Recovery).

**Recovery:** If documents don't appear, re-run the Worker command and read its
output for an error. If a link 404s, the file was moved/deleted — re-run the
Worker. If content is generic, update `career-profile.md`.

---

## WF-7 — Follow-ups

**Purpose:** Verify a follow-up date is saved and surfaced when due.

**Preconditions:** A job whose steps checklist has reached "Set a follow-up".

**Procedure & expected results:**
1. On "Set follow-up," pick a date **in the past** (to test surfacing) and click
   **Set follow-up** → **Expected:** the step completes.
2. Open the job detail → **Expected:** "Follow up: <date>" shows.
3. Open `/` (Today) → **Expected:** a **"Follow-ups due"** box lists that job.
4. Repeat with a **future** date on another job → **Expected:** it does **not**
   appear in "Follow-ups due" until that date.

**Pass/Fail:** PASS if past-due follow-ups surface on Today and future ones don't.

**Edge cases:** Clicking **Skip** completes the step with no date (no follow-up
tracked). Closed/rejected jobs never appear in "Follow-ups due."

**Recovery:** If a due follow-up doesn't show, confirm the date is today or earlier
and the job isn't rejected/closed; refresh Today.

---

## WF-8 — Add a job you found yourself

**Purpose:** Verify manual entry via the Scout writer.

**Preconditions:** App installed.

**Procedure & expected results:**
1. Terminal: `node scout/jobhq-add.mjs --json '{"company":"Test Co","role":"Frontend Engineer","url":"https://example.com/test1","score":78,"likelihood":"medium","rationale":"manual add test"}'`
   → **Expected:** `CREATED JOB-xxx [qualified] …`.
2. `/jobs` → **Expected:** "Test Co" under Qualified.
3. Run the same command again → **Expected:** `REPOST …` (no duplicate).
4. Cleanup: `sqlite3 data/jobs.db "DELETE FROM jobs WHERE company='Test Co';"`

**Pass/Fail:** PASS if the job is added once and the re-run dedupes.

**Edge cases:** Omitting `score` files it as **Sourced** (unscored).

**Recovery:** Bad JSON → the command prints "Bad JSON"; fix the quotes and retry.

---

## WF-9 — Repost & ghost-job detection

**Purpose:** Verify reposts are counted (not duplicated) and ghost-risk escalates.

**Preconditions:** App installed.

**Procedure & expected results:**
1. Add a job: `node scout/jobhq-add.mjs --json '{"company":"Ghosty","role":"Eng","url":"https://example.com/ghost","score":70}'` → **Expected:** CREATED.
2. Run the **same** command 5 more times → **Expected:** each prints `REPOST … (timesSeen=N)`, N rising to 6.
3. `sqlite3 data/jobs.db "SELECT times_seen, ghost_job_risk FROM jobs WHERE company='Ghosty';"` → **Expected:** `6|high`.
4. Cleanup: `sqlite3 data/jobs.db "DELETE FROM jobs WHERE company='Ghosty';"`

**Pass/Fail:** PASS if `times_seen` reaches 6 with one card and `ghost_job_risk` =
`high`.

**Edge cases:** The Scout can also pre-flag risk from a vague JD via
`"ghostJobRiskFloor":"high"`; this never downgrades a computed risk.

**Recovery:** None needed; it's read-only counting. If a duplicate card appears,
the URL or company+role differed — expected behavior.

---

## WF-10 — Gamification (streak, stats, badges)

**Purpose:** Verify streak (Sunday-neutral), weekly stats, and milestone badges.

**Preconditions:** Able to complete at least one application (WF-5/6).

**Procedure & expected results:**
1. Complete one application via a session (WF-5) → **Expected:** "Apps (7d)" on
   Today shows at least 1; a **First Application** badge appears.
2. Note the streak number after meeting your goal for the day → **Expected:** it
   increments; missing a **weekday** goal breaks it, but a **Sunday** with no
   activity does **not** break it.

**Pass/Fail:** PASS if a badge is awarded after the first application and the streak
behaves as described.

**Edge cases:** Lowering your goal mid-day can let you "meet" it and keep the
streak — by design (survivable streaks).

**Recovery:** Badges are recomputed on each Today load; if one seems missing,
refresh Today.

---

## WF-11 — Automated test suite (developer regression)

**Purpose:** Catch logic regressions after any change.

**Preconditions:** Dependencies installed.

**Procedure & expected results:**
1. `npm test` → **Expected:** all suites pass (ids, scoring, jobs/dedupe/repost,
   ghost-risk, queries, queue, sessions, streak, milestones, follow-up, files,
   migration).

**Pass/Fail:** PASS only if every test passes.

**Recovery:** A failing test names the broken behavior; do not operate on real data
until green.

---

## Full end-to-end acceptance run (the "real" test)

Run this once everything above passes and real alerts are flowing.

**Purpose:** Prove the entire pipeline from a real email to a tracked application.

**Preconditions:** WF-1, WF-2 pass; ≥1 real job alert in your job-alerts inbox.

**Procedure & expected results:**
1. `npm run dev` (leave running).
2. Run the Scout → roles appear, scored, on `/jobs`. *(WF-3)*
3. Open Today → Start session → work the top qualified role. *(WF-5)*
4. Generate docs → run the Worker → open the résumé + cover. *(WF-6)*
5. Submit the application on the company site; click **Mark submitted**.
6. Set a follow-up date. *(WF-7)*
7. Confirm: the job is under **Applied**, today's progress went up, a badge/streak
   updated, and the follow-up is recorded.

**Pass/Fail:** PASS if a role went from an email all the way to a tracked,
documented, applied job with a follow-up — without the app ever calling a paid AI
service.

**Recovery:** Use the per-workflow Recovery notes above for whichever stage fails;
fix that stage and resume from it.

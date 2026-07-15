<p align="center">
  <img src="public/brand/jobhq-mark.png" alt="JobHQ logo" width="110" />
</p>

# JobHQ — Your Job-Search Command Center

JobHQ is a personal app that runs on your own computer and turns the chaos of a
job search into a calm, guided daily routine. It finds roles worth applying to,
scores how good a fit they are, tailors your résumé and cover letter, walks you
through each application one step at a time, and keeps track of everything —
follow-ups, interviews, and outcomes.

> **The most important idea:** JobHQ the *app* never talks to any paid AI service.
> All the "smart" work (scoring roles, writing your documents) happens inside
> **Claude Code**, which runs on your existing Claude subscription. There is
> **no metered/per-use AI bill**. (Details in [Behind the scenes](#behind-the-scenes).)

---

## Table of contents
1. [What problem this solves](#what-problem-this-solves)
2. [How it works (the big picture)](#how-it-works-the-big-picture)
3. [Quick start](#quick-start)
4. [Prerequisites](#prerequisites)
5. [One-time setup](#one-time-setup)
6. [The complete workflow, end to end](#the-complete-workflow-end-to-end)
7. [Your normal day with JobHQ](#your-normal-day-with-jobhq)
8. [Command reference](#command-reference)
9. [Configuration](#configuration)
10. [Behind the scenes](#behind-the-scenes)
11. [Security & privacy](#security--privacy)
12. [Troubleshooting](#troubleshooting)
13. [Project structure](#project-structure)

---

## What problem this solves

A serious job search is repetitive and easy to drop:
- You skim dozens of postings, most of which you'll never hear back from.
- You re-tailor your résumé and cover letter for each one.
- You lose track of what you applied to, when, and whether you followed up.
- Motivation fades without visible progress.

JobHQ fixes this by **doing the repetitive parts for you and keeping you focused
on only the roles you can realistically win.** The biggest time-saver isn't faster
typing — it's the scoring step that filters out the ~80% of roles that aren't
worth your effort, so your energy goes where interviews are actually possible.

---

## How it works (the big picture)

Think of JobHQ as **three helpers and one filing cabinet**:

```
   ┌──────────────┐      ┌─────────────────────┐      ┌──────────────┐
   │   SCOUT      │      │   JOBHQ APP          │      │   WORKER     │
   │ (Claude Code)│ ───▶ │  (the filing cabinet │ ◀─── │ (Claude Code)│
   │ fetches jobs │      │   + your daily coach)│      │ writes your  │
   │ from job APIs│      │  shows the pipeline, │      │ résumé +     │
   │ scores them  │      │  guides each step,   │      │ cover letter │
   └──────────────┘      │  tracks everything   │      └──────────────┘
                         └─────────────────────┘
```

- **The Scout** fetches fresh postings from **compliant job APIs** (no scraping),
  scores each 0–100 against your real background, and files them into JobHQ.
  *You run it with one command — the Find Jobs page shows you the exact one.*
- **The JobHQ app** is the website you look at in your browser. It's "dumb" on
  purpose — it stores and displays what the Scout and Worker produced and walks
  you through each application. It never calls AI.
- **The Worker** generates the tailored résumé and cover letter for a role when
  you click Generate. *The app shows you the one command to run.*

You are always in control. Nothing is sent anywhere automatically; **you** review
and submit every application.

---

## Quick start

1. **Install & run** — `npm install` then `npm run dev`, open
   `http://localhost:3200`.
2. **Follow the guided setup.** First launch opens an onboarding wizard that
   checks your Claude Code install, lets you pick a model per agent, builds
   your career profile from your pasted résumé + a LinkedIn import, creates
   your first search (any industry), and optionally saves free job-API keys —
   all locally.
3. **Run the Scout** — copy the command from the **Find Jobs** page into your
   terminal. Fresh scored roles (75+ only) appear in your pipeline.
4. **Open "Today" and start a session** — JobHQ walks you through applying,
   one guided step at a time, and writes your tailored résumé + cover letter
   when you click Generate.

---

## Prerequisites

- **Node.js 20+** and **npm** (`node -v` should print v20 or higher).
- **Claude Code** installed and logged in with a **Claude Pro or Max
  subscription** (this is what makes the Scout and Worker run at no per-use cost).
- **LibreOffice** (for turning résumés into PDF) — check with `which soffice`.
- *(Optional)* **Free job-API keys** for broader sourcing — the onboarding
  wizard walks you through them. The Scout works with **zero keys**
  (RemoteOK + Greenhouse/Lever company boards).

Document generation is fully self-contained — the résumé/cover generators ship
with the repo. (If you have your own `resume-writer` Claude Code skill, set
`RESUME_WRITER_DIR` and it's used instead; see
[docs/CLAUDE-DEPENDENCIES.md](docs/CLAUDE-DEPENDENCIES.md).)

**Credentials you do NOT need:** no database passwords, no paid services. The
optional job-API keys are all free tiers. Everything runs locally.

---

## One-time setup

### 1. Install and start
```bash
cd jobhq
npm install            # one time
npm run dev            # leave running; open http://localhost:3200
```
The local database (`data/jobs.db`) is created and migrated automatically the
first time the app runs. Nothing leaves your computer.

### 2. (Optional) Add free job-API keys for broader coverage
The onboarding wizard can save these for you, or do it by hand:
```bash
cp .env.example .env      # then paste in any keys you have
```
- **Adzuna** (broad US coverage + date filtering): free key at
  <https://developer.adzuna.com> → set `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`.
- **JSearch** (LinkedIn/Indeed-posted roles via Google for Jobs): free tier at
  RapidAPI → set `RAPIDAPI_KEY`.

### 3. Configure what to search for
The onboarding wizard writes `scout/searches.json` and your first Profile from
your answers — for **any industry** (nursing, legal, trades, tech, …). To tune
later: edit `scout/searches.json` directly, or manage Profiles in the app —
the Scout scores against the active profile's criteria.

### 4. Verify (optional)
`node scout/fetch-jobs.mjs --days 7` → prints a JSON list of fresh postings and
a per-source summary.

---

## The complete workflow, end to end

### Stage 1 — Sourcing: fill the pipeline
Open **Find Jobs** in the app. It shows the exact Scout command — copy it into
your terminal. Claude Code fetches recent postings (7 days on a first run, 24h
daily), scores every role 0–100 against your background and active profile, and
saves them. Scores ≥ 75 become **Qualified**; anything below 75 is filtered
out of your results (kept invisibly only so duplicates stay blocked).
Re-running is safe — duplicates just bump a "seen again" counter. When it
finishes, the Find Jobs page lists what arrived.

### Stage 2 — Review: the pipeline
Open **Jobs**. Click any row for the detail view: score, reasoning ("Why"), pay,
the posting link, the full job description, and a ghost-job risk flag (a high
repost count means *be skeptical — the company may not really be hiring*).

### Stage 3 — The guided application
Every qualified job's detail page has an **Application steps** checklist:
review fit → generate documents → review documents → fill application → submit →
set follow-up. On **Today**, set your daily goal and click **Start session** —
it takes you to your top qualified role. Completing "Submit" moves the job to
**Applied**, ticks your daily goal, and can earn milestones.

### Stage 4 — Generate documents (the Worker)
Click **Generate documents** on a job. The app queues the request and shows you
one command — paste it into your terminal. Claude Code reads the queue, tailors
your résumé (via the resume-writer skill) and writes a cover letter into
`applications/<company>/<role>/`, then records them. Refresh the page — the
documents appear as openable links (also collected under **Documents** in the
sidebar).

### Stage 5 — Apply & track
Open the documents, do a final read, fill out the company's form yourself
(JobHQ never auto-submits), then mark the submit step done. The job moves to
**Applied** with today's date.

### Stage 6 — Follow-ups
Set a follow-up date on the last step (defaults to one week out). When it
arrives, the job surfaces in **"Follow-ups due"** on Today.

---

## Your normal day with JobHQ

1. `npm run dev`, open `http://localhost:3200`.
2. Run the Scout (copy the command from Find Jobs) to pull new roles.
3. Open **Today**: check follow-ups due, click **Start session**.
4. Work the guided steps on each job: review → generate → run the Worker
   command → skim the docs → submit on the company site → set a follow-up.
5. Hit your goal, watch the streak tick up, and stop. Tomorrow it remembers
   where you left off.

---

## Command reference

| Action | Command | Where |
|---|---|---|
| Install (one time) | `npm install` | Terminal, in `jobhq/` |
| Start the app | `npm run dev` → `http://localhost:3200` | Terminal (leave running) |
| Preview what sourcing will pull | `node scout/fetch-jobs.mjs --days 7` | Terminal |
| Run the Scout (fetch + score) | copy it from the **Find Jobs** page | Claude Code |
| Run the Worker (generate docs) | copy it from the job's **Generate** panel | Claude Code |
| Run the tests | `npm test` | Terminal |
| Typecheck | `npm run typecheck` | Terminal |
| Add a role you found yourself | **Add a job** button in the app | Browser |

---

## Configuration

- **Onboarding** — re-run the guided setup anytime from Settings → "Re-run
  guided setup"; Settings also shows the same setup-health checks.
- **`profile/career-profile.md`** — your honest career record (built by
  onboarding from your résumé text + the LinkedIn import; untracked). The
  Scout scores against it and the Worker writes documents from it.
- **LinkedIn import** — enter your profile URL and JobHQ opens *your own
  browser* (your own login, a visible window, persistent local profile) to
  capture a snapshot of your own profile: screenshot + text, saved locally to
  `profile/linkedin/`. One capture by default; the refresh trigger in Settings
  is hard-capped at once a month, server-side. A one-time Claude command
  (`scripts/validate-profile.md`) reconciles the snapshot against your résumé
  so the career profile stays accurate.
- **Profiles (in the app)** — each profile is a targeted search: target titles,
  keywords, comp floor, remote rules, and its own pipeline. The active profile
  drives the Scout's scoring and the default views.
- **Per-agent models** — the Scout and Worker can run different Claude models
  (chosen in onboarding, stored in Settings; the copyable commands include
  `--model`).
- **`scout/searches.json`** — what the deterministic fetcher pulls (copied from
  `searches.example.json`; untracked because it's personal).
- **`.env`** — optional free job-API keys (see `.env.example`).
- **`DATABASE_PATH`** — override the database location (default `data/jobs.db`).
- **Daily goal, display name, theme, notifications** — in-app Settings.

---

## Behind the scenes

**Why there's no AI bill.** JobHQ has three parts; only two use AI, and both run
*inside Claude Code* on your flat subscription — never a metered, pay-per-use API:
- **The app** = plain software. It reads/writes a local SQLite database and
  serves web pages. **Zero AI calls.**
- **The Scout & Worker** = Claude Code sessions you trigger yourself.

**What's "rules" vs. "AI":**
- *Rules (plain software):* storing jobs, counting reposts, deduping, the
  pipeline, steps, streaks, stats, the database. Deterministic and unit-tested.
- *AI (Claude Code):* judging fit and scoring, writing your résumé and cover
  letter.

**Compliance.** This design follows Anthropic's terms: ordinary individual use of
Claude Code via your subscription, you-triggered (not an unattended service),
nothing routed on behalf of others, no auto-submitting applications. Full notes
are in `docs/superpowers/specs/2026-06-20-jobhq-design.md` §13.

---

## Security & privacy

- **Local-first:** all data lives in `data/jobs.db` and `applications/` on your
  machine. There is no server, no account, no telemetry.
- **Cross-origin guard:** state-changing API requests are rejected unless they
  come from localhost (protects against CSRF/DNS-rebinding while the dev server
  runs).
- **Safe file serving:** generated documents are served only from inside the
  `applications/` folder, with symlink and path-traversal protection.
- **No secrets in the repo:** API keys live in the untracked `.env`; your search
  config in the untracked `scout/searches.json`.
- **Publishing a fork?** Read [docs/PUBLISHING.md](docs/PUBLISHING.md) first —
  never push a personal repo's git history publicly.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Scout finds 0 roles | Keywords too narrow, or all already in the DB | Run `node scout/fetch-jobs.mjs --days 7` to see raw counts; broaden `queries`/`roleIncludes` in `scout/searches.json`; add Adzuna/JSearch keys for breadth |
| A source says "SKIPPED" | Missing API key (Adzuna/JSearch) or a source outage | Expected without keys — others still run. Add keys in `.env` to enable |
| Too many off-target roles | Filters too broad | The Scout still scores them low (→ skip); tighten `roleIncludes`/`excludeTitles` |
| `npm run dev` error about port | Port 3200 already in use | Close the other process, or `npm run dev -- --port 3201` |
| Documents step never finishes | You haven't run the Worker yet, or it errored | Run the command from the Generate panel; check its output |
| Document links 404 | The generated file was moved/deleted | Re-run the Worker to regenerate it |
| Worker can't make a PDF | LibreOffice missing | Install LibreOffice; confirm `which soffice` |
| Résumé content looks generic/wrong | `career-profile.md` is out of date | Update `~/.claude/skills/resume-writer/assets/career-profile.md` |
| Streak reset unexpectedly | A weekday goal wasn't met (Sundays are neutral) | Lower your daily goal on hard days so the streak stays survivable |
| Database seems wrong | — | Your data is just the file `data/jobs.db`; back it up by copying it |

---

## Project structure

```
jobhq/
├── README.md                  ← you are here
├── CLAUDE.md                  ← how Claude Code should operate this repo
├── LICENSE                    ← MIT
├── data/jobs.db               ← your private database (untracked)
├── drizzle/                   ← database migrations (applied automatically)
├── .env.example               ← template for optional free job-API keys
├── profile/                   ← career-profile template (+ your untracked real one)
├── scout/                     ← THE SCOUT (sourcing)
│   ├── fetch-jobs.mjs         ← fetches postings from job APIs (no scraping)
│   ├── searches.example.json  ← template for YOUR search config (copy → searches.json)
│   ├── scout-playbook.md      ← the instructions Claude follows to source jobs
│   ├── jobhq-add.mjs          ← writes a job into the database (dedupe/score/JD)
│   └── run-scout.sh           ← headless runner (advanced)
├── scripts/                   ← THE WORKER (document generation)
│   ├── process-queue.md       ← the instructions Claude follows to make docs
│   ├── gen-resume.mjs         ← bundled résumé .docx generator (no skill needed)
│   ├── gen-cover.mjs          ← bundled cover-letter generator
│   └── queue-cli.mjs          ← records finished documents
├── applications/              ← generated résumé & cover per listing (untracked)
├── src/                       ← the app (Next.js): pages, API, logic
└── docs/                      ← rubric, QA plan, dependencies, publishing guide,
    └── superpowers/specs/     ← design specs (incl. §13 compliance notes)
```

## License

MIT — see [LICENSE](LICENSE).

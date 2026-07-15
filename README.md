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
3. [Get it running — step by step, from zero](#get-it-running--step-by-step-from-zero)
4. [Prerequisites](#prerequisites)
5. [After the wizard: optional tuning](#after-the-wizard-optional-tuning)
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

## Get it running — step by step, from zero

This walkthrough assumes you've **never used GitHub, don't have a GitHub
account, and have never opened a terminal.** None of that is required. Plan
for about 15 minutes. (Already comfortable with git and Node? The short
version: clone, `npm install`, `npm run dev`, open `http://localhost:3200`,
follow the wizard.)

JobHQ is a **local app**: it runs entirely on your own computer, and your
browser is just the window you look at it through. Nothing is uploaded
anywhere, and there is no account to create.

### Step 1 — Download the code (no GitHub account needed)

1. On this page (the JobHQ GitHub page), find the green **`<> Code`** button
   near the top right of the file list.
2. Click it, then click **Download ZIP**.
3. Find the downloaded file (usually in your **Downloads** folder) and
   double-click it to unzip. You'll get a folder named **`jobhq-main`**.
4. Move that folder somewhere you'll remember. You can rename it to just
   **`jobhq`** if you like.
   - **Mac:** your **Documents** folder is perfect.
   - **Windows:** pick a spot that **isn't synced by OneDrive** — on many PCs
     "Documents" secretly lives inside OneDrive. Your user folder itself
     (e.g. `C:\Users\<you>\jobhq`) is ideal. This keeps your private
     job-search data (and thousands of app files) out of cloud sync.

That's the whole "GitHub part." (If you ever want to update to a newer
version later, you download the ZIP again the same way — your data is kept in
separate files and isn't affected. Git users can `git clone` and `git pull`
instead.)

### Step 2 — Install Node.js (the engine that runs the app)

1. Go to <https://nodejs.org> and download the **LTS** version for your
   computer (Mac or Windows).
2. Open the downloaded installer and click through it — the default choices
   are all fine.

Node.js is the runtime JobHQ runs on. It's free, made by the OpenJS
Foundation, and installing it doesn't change anything else on your computer.

### Step 3 — Open a terminal *in the JobHQ folder*

The terminal is just a way to type a command to your computer. You only need
two commands, ever.

**On a Mac:**
1. Open **Finder** and navigate to the `jobhq-main` folder (don't go inside
   it — just find it).
2. **Right-click the folder** → **Services** → **New Terminal at Folder**.
   (If you don't see that option: open the **Terminal** app from
   Applications → Utilities, type `cd ` — with a space — then drag the
   folder onto the Terminal window and press **Return**.)

**On Windows:**
1. Open **File Explorer** and navigate to the `jobhq-main` folder.
2. Open the folder, then **Shift + right-click** on empty space inside it →
   **Open PowerShell window here** (or **Open in Terminal**).

You should see a window with a blinking cursor, "at" the jobhq folder.

### Step 4 — Install and start JobHQ (the only two commands)

Type this and press Enter (it downloads the app's building blocks — one time
only, takes a minute or two):

```
npm install
```

> **Windows: seeing `npm.ps1 cannot be loaded because running scripts is
> disabled on this system`?** That's PowerShell's out-of-the-box security
> default, not something you broke. One-time fix — paste this, press Enter,
> then answer `Y`:
>
> ```
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```
>
> It allows locally-installed programs like npm to run, applies only to your
> user account, and needs no administrator rights. Then run `npm install`
> again. (Alternative: use **Command Prompt** instead of PowerShell — it
> isn't affected.)

When it finishes, type this and press Enter:

```
npm run dev
```

After a few seconds you'll see something like `Ready on http://localhost:3200`.
**Leave this window open** — it *is* the app running. Now open your web
browser and go to:

> **http://localhost:3200**

### Step 5 — Follow the setup wizard

The first launch opens a guided setup that handles everything else, in plain
English: it checks for **Claude Code** (and shows you exactly how to install
it — you'll need a Claude **Pro or Max** subscription, which is what lets the
AI run at no per-use cost), lets you pick a model for each agent, builds your
career profile from an uploaded résumé (or your typed work history) plus a
LinkedIn import, sets up your first job search for **any industry**, and
optionally adds free job-source keys. Everything stays on your computer.

### Stopping and coming back later

- **To stop:** click on the terminal window and press **Ctrl + C** (yes,
  Ctrl + C on Mac too), or just close the window.
- **To start again:** open a terminal in the folder (Step 3) and run
  `npm run dev` — that's it. **All your data is exactly where you left it**:
  your pipeline, application history, documents, streak — everything. It's
  stored in files inside the jobhq folder, so it survives restarts, reboots,
  and app updates.

### Your first real run

1. Open **Find Jobs** and copy the command it shows into your terminal —
   Claude finds and scores fresh roles (only 75+ fits reach your pipeline).
2. Open **Today** and click **Start today's session** — JobHQ walks you
   through each application step by step, and writes your tailored résumé +
   cover letter when you click Generate.

---

## Prerequisites

Everything here is **checked for you by the setup wizard** (and again anytime
under Settings → Setup health) — this list is just the reference:

- **Node.js 20+** and **npm** — installed in [Step 2 above](#step-2--install-nodejs-the-engine-that-runs-the-app).
- **Claude Code** installed and logged in with a **Claude Pro or Max
  subscription** (this is what makes the Scout and Worker run at no per-use
  cost). The wizard shows the exact install commands.
- **LibreOffice** (optional — turns résumés into PDFs; you still get `.docx`
  without it). Free at <https://www.libreoffice.org/download/>.
- *(Optional)* **Free job-API keys** for broader sourcing — the wizard walks
  you through them. The Scout works with **zero keys**
  (RemoteOK + Greenhouse/Lever company boards).

Document generation is fully self-contained — the **resume-writer skill ships
with the repo** and JobHQ installs it into your Claude setup automatically
during onboarding (an existing customized skill is never overwritten; see
[docs/CLAUDE-DEPENDENCIES.md](docs/CLAUDE-DEPENDENCIES.md)).

**Credentials you do NOT need:** no database passwords, no paid services. The
optional job-API keys are all free tiers. Everything runs locally.

---

## After the wizard: optional tuning

The setup wizard handles installation and configuration. These are the knobs
for later, if you want them:

### Job-API keys by hand
The wizard can save these; to do it manually instead:
```bash
cp .env.example .env      # then paste in any keys you have
```
- **Adzuna** (broad US coverage + date filtering): free key at
  <https://developer.adzuna.com> → set `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`.
- **JSearch** (LinkedIn/Indeed-posted roles via Google for Jobs): free tier at
  RapidAPI → set `RAPIDAPI_KEY`.

### Tune what the Scout searches for
The wizard writes `scout/searches.json` and your first Profile from your
answers — for **any industry** (nursing, legal, trades, tech, …). To tune
later: edit `scout/searches.json` directly, or manage Profiles in the app —
the Scout scores against the active profile's criteria.

### Verify sourcing works
`node scout/fetch-jobs.mjs --days 7` → prints a JSON list of fresh postings and
a per-source summary. The local database (`data/jobs.db`) is created and
migrated automatically the first time the app runs.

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
- **LinkedIn import** — two ways, both keep your data local:
  1. **Browser capture** — enter your profile URL and JobHQ opens *your own
     browser* to snapshot your profile (sign in with your LinkedIn **email +
     password**, not "Continue with Google" — Google blocks sign-in in
     automated windows). Refreshes are hard-capped at once a month.
  2. **PDF upload (always works)** — on LinkedIn, open your profile → **More**
     → **Save to PDF**, then upload that file. No login, no browser needed —
     use this if the browser capture hits a security warning.
  Either way it's saved to `profile/linkedin/`, and a one-time Claude command
  (`scripts/validate-profile.md`) reconciles it against your résumé.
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
| Windows: `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell's default execution policy | Run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`, answer `Y`, retry — or use Command Prompt instead (details in [Step 4](#step-4--install-and-start-jobhq-the-only-two-commands)) |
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

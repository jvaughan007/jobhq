# JobHQ Desktop — UX Design Specification

**Status:** Draft for review → input to Claude Design
**Date:** 2026-06-24
**Author:** Claude (project brainstorming session)
**Audience:** Claude Design (UI generation) + implementing engineers

---

## 0. How to read this document

This spec documents the **entire intended user experience** of JobHQ Desktop so the
product feels cohesive from first launch to daily use. It is written to be handed to
**Claude Design** to generate the UI, and to engineers to build the foundation.

Every screen and flow is tagged with a build phase:

- **[v1]** — built in the first foundation release.
- **[v1-lite]** — a minimal version ships in v1; the full version is [P2].
- **[P2]** — documented here for cohesion, built in a later phase.

The whole experience is designed as one system regardless of phase, so the v1 build
and later phases share navigation, visual language, and patterns. Where a decision
has non-obvious reasoning, a **Why** note follows.

---

## 1. Product summary

JobHQ is a **local-first desktop application** that runs an AI-assisted job search on
the user's own machine. It sources jobs from compliant job-board APIs, scores each
against the user's real background, prepares tailored resumes and cover letters, and
tracks every application through to follow-up — all while the user's data stays on
their computer.

The AI work is performed by **Claude** running locally on the user's own Claude Pro/Max
subscription (via Claude Code), so there is no per-token cost and no data sent to a
JobHQ server. JobHQ has no server; there is no JobHQ account.

### Target user
A **non-technical job seeker on Windows or Mac** who has never used a terminal. They
may be intimidated by "developer tools." The product must feel like a polished
consumer/SaaS application, never like a command-line wrapper.

### Core promise (shown on the welcome screen)
> Your private, AI-powered job-search command center. It runs on your computer, your
> data never leaves it, and Claude does the heavy lifting.

---

## 2. Design principles

These principles resolve trade-offs throughout the spec.

1. **Non-technical first.** No jargon in the UI. "Connect Claude," not "authenticate
   the Claude Code CLI via OAuth." Every technical prerequisite is hidden behind a
   guided step with plain-English explanation and a clear "what this is / why we need
   it" sentence.
2. **Foolproof over flexible.** Prefer one obvious path with smart defaults over
   configurable power. Advanced options live in Settings, collapsed by default.
3. **Local-first and private — and say so.** Privacy is a feature. Surface "stays on
   your computer" reassurance at the moments users worry (onboarding, connecting
   Claude, choosing a folder).
4. **Honest async.** AI steps take real time (sourcing, generating). Never fake
   instant results. The "Claude is working" pattern (§6.5) makes waiting calm and
   legible, with progress and realistic time expectations.
5. **Always show the next step.** The user should never wonder what to do next. Empty
   states, dashboards, and success screens all point to the single best next action.
6. **Trustworthy, not playful.** Professional-neutral aesthetic (§5). Calm confidence.
   Celebratory moments are subtle (a quiet milestone toast), never gamified noise.
7. **Recoverable.** Every error explains what happened, why, and the one button that
   fixes it. The app self-checks its prerequisites and offers repair.

---

## 3. Visual design system

**Direction:** Professional SaaS, neutral — the calm competence of Notion / Stripe /
Linear dashboards. Light mode is the default; dark mode is available (Settings).

### 3.1 Color
A neutral foundation with a single, confident accent.

- **Neutrals (light):** near-white app background (`#FAFAFA`), white surfaces/cards
  (`#FFFFFF`), hairline borders (`#E7E7E9`), primary text (`#18181B`), secondary text
  (`#6B7280`), muted text (`#9CA3AF`).
- **Accent (brand):** a single trustworthy indigo/blue (e.g. `#4F46E5`) used for
  primary actions, active nav, focus rings, and progress. Used sparingly — color is a
  signal, not decoration.
- **Semantic:** success green, warning amber, danger red, info blue — each as a
  text/border/soft-bg trio for badges and banners.
- **Score bands** (used on score chips, §5 components): a restrained scale, not a
  rainbow — e.g. strong (green), apply (blue), borderline (amber), skip (gray).
- **Dark mode:** near-black surfaces (`#0B0B0F` bg, `#16161A` cards), inverted text,
  same accent. Defined as token overrides so Claude Design produces both from one set.

**Why one accent:** non-technical users read color as meaning. A disciplined palette
makes scores, statuses, and primary actions instantly legible and keeps the app from
feeling "techy" or busy.

### 3.2 Typography
- **Type family:** a clean, modern sans (Inter or the system UI stack as fallback).
  No decorative fonts.
- **Scale (suggested):** Display 28/34 semibold; H1 22/30 semibold; H2 18/26 semibold;
  Body 14/22 regular; Small 13/20; Caption 12/16. Numeric/tabular figures for scores,
  dates, and counts.
- **Usage:** generous line-height for body copy (readability for anxious readers),
  semibold (not bold) headings for a calm tone.

### 3.3 Spacing, radius, elevation
- **Spacing scale:** 4 / 8 / 12 / 16 / 24 / 32 / 48 px. Generous padding inside cards
  (20–24px) and between sections (24–32px).
- **Radius:** 8px default (inputs, buttons, chips), 12px cards, 16px modals/wizard
  panels.
- **Elevation:** mostly flat with hairline borders; soft shadows only for raised
  surfaces (modals, dropdowns, toasts). Avoid heavy drop shadows.

### 3.4 Core components (the kit Claude Design should produce)
Document these as reusable components with all states (default / hover / focus /
active / disabled / loading / error where applicable):

- **Buttons:** primary (accent), secondary (outline), ghost, destructive; sizes
  sm/md/lg; with optional leading icon and loading spinner state.
- **Inputs:** text, textarea, select/dropdown, file picker, folder picker, toggle,
  checkbox, radio, segmented control; each with label, helper text, and error text.
- **Cards:** standard content card; interactive/clickable card (hover lift);
  stat/metric card.
- **Tables/lists:** dense rows with hover, selection, sticky header, sortable columns,
  row actions (kebab menu); responsive collapse to stacked cards at narrow widths.
- **Badges & chips:** status pill (pipeline stage), **score chip** (number + band
  color + label), source tag, "provisional/verify" badge, count badges.
- **Navigation:** left sidebar nav item (icon + label, active/hover), top bar with
  page title + global actions, breadcrumb (where nesting exists).
- **Feedback:** toast/snackbar (success/info/warning/error, auto-dismiss + manual),
  inline banner (persistent context-level message), tooltip, confirmation dialog
  (AlertDialog), empty-state block, skeleton loaders.
- **Wizard:** stepper/progress header (numbered steps with done/active/upcoming),
  wizard panel layout (title, body, illustration slot, primary/secondary footer
  actions, back link).
- **Progress:** linear progress bar, indeterminate spinner, **activity log stream**
  (the "Claude is working" panel, §6.5) with timestamped lines and a current-status
  headline.
- **Status indicator:** the **Claude connection pill** (§6.6) — connected / working /
  needs attention.

### 3.5 Iconography
A single consistent line-icon set (e.g. Lucide). Icons support labels; never
icon-only for primary navigation or actions a non-technical user must find.

### 3.6 Voice & microcopy
- Warm, plain, concise. Second person ("Let's connect Claude"). Verbs over nouns.
- Explain prerequisites in one sentence with a benefit ("This lets Claude write your
  resumes for free using your subscription.").
- Errors are blameless and actionable ("Claude isn't connected yet — let's fix that"
  + button).
- Numbers get context ("6 jobs ready to review," not "6").

### 3.7 Accessibility & window behavior
- WCAG AA contrast for all text and UI; visible focus rings; full keyboard
  navigation; respects OS reduced-motion.
- **Minimum window size:** 1024×700. Primary layout targets 1280×800. Below ~900px
  wide, the sidebar collapses to icons and tables collapse to stacked cards.
- Hit targets ≥ 40px; form fields and buttons comfortably sized.

---

## 4. Information architecture & navigation

### 4.1 Top-level structure
After onboarding, the app uses a **persistent left sidebar** + top bar.

**Sidebar (primary nav):**
1. **Today** (dashboard / home)
2. **Jobs** (pipeline)
3. **Find Jobs** (run sourcing)
4. **Resume** [P2 area; v1 shows current resume + per-job docs]
5. **Settings**

Sidebar footer: the **Claude connection pill** (§6.6) and app version / "About".

**Top bar:** current page title, contextual primary action (e.g. "Find new jobs" on
Jobs), and a global "+ Add a job" affordance.

**Why a sidebar (vs top tabs):** it scales to the few sections we have, keeps the
Claude status always visible in the footer, and reads as a professional dashboard
(matches the chosen aesthetic).

### 4.2 Primary navigation map
```
First launch ─▶ Onboarding (full-screen, no sidebar)
                  └─▶ Main app (sidebar shell)
                        ├─ Today  ──────────────┐
                        ├─ Jobs ─▶ Job detail    │ all reachable
                        ├─ Find Jobs ─▶ results ──┤ from sidebar
                        ├─ Resume [P2]            │
                        └─ Settings              ─┘
```

---

## 5. Global UI states (apply to every screen)

Document each screen with these states; conventions below.

- **Loading:** skeletons for content regions (never spinners-only for full pages).
  Long AI operations use the activity panel (§6.5), not a skeleton.
- **Empty:** a centered empty-state block — icon, one-line headline, one sentence of
  guidance, and the single best action button. Examples in each screen section.
- **Error:** inline banner (recoverable, page-level) or full-screen error (blocking,
  e.g. Claude not connected) — always with cause + fix button. Catalog in §11.
- **Success/confirmation:** toast for transient confirmations; inline success state
  for completed flows; subtle milestone toast for streak/first-application moments.
- **Disabled/guarded:** when a prerequisite is missing (e.g. Claude not connected),
  AI actions are visibly disabled with a tooltip explaining why + a link to fix.

---

## 6. Cross-cutting patterns

### 6.1 The "designated root folder" model
All user data lives under one **workspace folder** chosen during onboarding (default:
`Documents/JobHQ`). It contains the jobs database, the `applications/` documents tree,
the career profile, and config. The app and Claude both operate only within this
folder.

- Shown in Settings with an "Open folder" button and the full path.
- Reinforced in onboarding: "Everything JobHQ creates lives in this one folder on your
  computer. You can back it up, move it, or delete it anytime."

**Why:** directory scoping is both a safety boundary (Claude can't roam the disk) and a
trust/portability story for non-technical users (one folder = all my stuff).

### 6.2 First-run detection
On launch the app self-checks prerequisites in order: (1) Claude connected?
(2) workspace chosen? (3) profile seeded? Any missing prerequisite routes the user to
the matching onboarding step rather than the main app. A persistent **Setup health**
check is also available in Settings (§10).

### 6.3 Confirmation & destructive actions
Destructive or hard-to-undo actions (delete is **never** offered — archive only, per
project rule) use AlertDialog with explicit consequence text. Archiving is one-click
with an undo toast.

**Why no delete:** matches the established product rule — jobs are archived, never
hard-deleted, so history and dedup are preserved.

### 6.4 Notifications
In-app toasts for all confirmations. Optional OS notifications (Settings toggle) for
long-running completions ("Claude finished preparing 4 applications") so users can
leave the app during a sourcing run.

### 6.5 The "Claude is working" pattern (signature pattern)
Used whenever Claude runs (Find Jobs, Generate documents). This is the most important
async pattern in the app.

**Anatomy:**
- A **status headline** that updates in plain English ("Searching job boards…",
  "Scoring 38 roles against your profile…", "Writing your resume for Acme…").
- A **linear progress** indicator (determinate when step counts are known, otherwise a
  calm indeterminate bar).
- A **realistic time expectation** ("This usually takes 1–3 minutes").
- An **activity log stream** (collapsible) with timestamped lines for users who want
  detail — reframes "watching a terminal" as a friendly progress feed.
- **Non-blocking:** the user can navigate away; a compact "Claude is working" chip
  stays in the top bar / sidebar with progress, and a toast/OS notification fires on
  completion.
- **Cancelable:** a clearly labeled "Stop" with confirmation.

**States:** queued → running (with sub-steps) → success (results summary + next
action) → partial (some results, some failures, each explained) → failed (cause +
retry).

**Why:** the underlying work is Claude Code doing multi-minute agentic runs. Hiding it
behind a fake spinner feels broken; exposing a raw terminal scares non-technical
users. This pattern is honest and calm — the core of making an AI tool approachable.

### 6.6 Claude connection status (always visible)
A **pill in the sidebar footer** reflects engine state at all times:
- **Connected** (green dot) — "Claude connected."
- **Working** (animated) — "Claude is working…" (links to the active run).
- **Needs attention** (amber) — "Claude needs to reconnect" → opens the fix flow
  (login expired, app not found, etc.).

Clicking the pill opens a small popover with details and a "Manage connection" link to
Settings.

---

## 7. Onboarding & first-run experience [v1]

Full-screen, no sidebar, centered wizard panel with a left progress rail. A calm,
linear, can't-get-lost flow. Steps:

### 7.0 Stepper
`Welcome → Connect Claude → Choose your workspace → Your basics → You're ready`
The stepper shows all five steps; completed steps get a check; the user can go back but
not skip ahead past an incomplete prerequisite.

### 7.1 Welcome [v1]
- **Content:** product name/logo, the core promise (§1), 3 short value bullets
  ("Finds jobs that fit you," "Writes tailored resumes & cover letters," "Tracks every
  application — privately, on your computer"). A single primary button: **"Get
  started."** Secondary text link: "How it works" (opens a short explainer modal).
- **Reasoning:** set the private/local + AI-does-the-work expectation before asking for
  anything.

### 7.2 Connect Claude (the critical step) [v1]
This step makes the hardest technical prerequisite foolproof. It is itself a small
sub-wizard with automatic detection driving which sub-state shows.

**Sub-states:**
1. **Explainer (always first):** "JobHQ uses Claude to do the AI work. It runs on your
   computer using your own Claude subscription, so it's free to run and your data stays
   private." Button: **"Connect Claude."** Link: "What's a Claude subscription?"
   (modal explaining Pro/Max + a link to sign up if they don't have one).
2. **Detecting:** brief auto-check for Claude Code on the machine (spinner +
   "Checking your computer for Claude…").
3. **Not installed → guided install:** plain-language explanation that a small free
   helper from Anthropic is needed, with the **most automated install path available
   per OS**:
   - Preferred: a **"Install Claude" button** that runs the install in the background
     with a progress feed (the app shells the official installer; no terminal shown).
   - Fallback: clearly numbered manual instructions with a copy button and a "I've
     done it — check again" button, plus a link to the official docs.
   - Windows and Mac get OS-specific copy and screenshots.
4. **Installed but not signed in → guided login:** "Now sign in to your Claude
   account." A **"Sign in to Claude" button** launches the official login; the app
   waits and detects completion automatically ("Waiting for you to finish signing in
   in your browser…"). On success, auto-advance.
5. **Verifying:** a tiny real probe ("Making sure everything works…") that confirms
   Claude can actually run a trivial task.
6. **Connected:** green success state, auto-advance to workspace step.

**Error/edge states:** install failed (show cause + retry + manual fallback); login
didn't complete (retry); subscription not active / API-key-only environment detected
(explain that a Pro/Max subscription is recommended and why); offline (explain network
needed for sign-in).

**Reasoning:** this is where non-technical users would otherwise fail. Detection +
one-button actions + automatic completion-watching + a verify probe turns a
multi-command CLI setup into a wizard the user can't fail silently.

### 7.3 Choose your workspace [v1]
- **Content:** explain the single-folder model (§6.1) in one sentence. Show the
  **default** (`Documents/JobHQ`) preselected with a "Use this folder" primary button
  and a "Choose a different folder…" secondary (native folder picker). Privacy
  reassurance line beneath.
- **States:** default suggested; custom selected (show path); folder not writable
  (error + pick another); existing JobHQ data found in folder (offer to "Use existing
  data" vs "Start fresh").
- **Reasoning:** a strong default means most users click once; the picker serves those
  who care; the "existing data" case supports reinstalls/moves.

### 7.4 Your basics [v1-lite]
Seeds the minimum profile needed to score jobs and generate a first resume.

- **v1-lite content:** a short single-screen form — name, location, target role(s)/
  titles, years of experience, top skills, remote preference, comp floor. Plus the key
  choice that links to Phase 2: **"Do you already have a resume?"**
  - **Yes → Import** [P2 deep flow; v1-lite accepts a file and stores it] — "Great, we
    can optimize it later."
  - **No → we'll help you build one** [P2 deep flow] — "We'll guide you through it
    later."
- **Reasoning:** v1 needs enough profile to run the pipeline; the full guided resume
  intake (forms-to-generate, import-to-optimize) is the Phase-2 centerpiece (§9) but is
  introduced here so the journey feels whole.

### 7.5 You're ready [v1]
- **Content:** success screen. "You're all set." A primary CTA to the single best
  first action: **"Find your first jobs"** (runs the Scout). Secondary: "Take a quick
  tour." The app then enters the main shell on **Today**.

---

## 8. Main application screens [v1]

### 8.1 Today (dashboard / home) [v1]
The daily landing screen. Calm, scannable, action-oriented.

- **Header:** greeting + date; the day's primary CTA.
- **Goal card:** adjustable daily application goal with progress ("2 of 3 done") and
  the streak indicator (Sunday-neutral per existing rules). Inline goal adjuster.
- **Quick actions:** "Find new jobs," "Review qualified jobs (N)," "Continue an
  application."
- **Follow-ups due:** list of applications whose follow-up date is today/overdue, each
  with a one-click action.
- **Pipeline snapshot:** small stat cards (Qualified / Applied / Interviewing /
  This-week activity).
- **States:** empty (fresh install — big friendly "Find your first jobs" block);
  loading (skeletons); error (banner if data can't load).
- **Reasoning:** answers "what should I do today?" in one glance — directly serves the
  "always show the next step" principle.

### 8.2 Jobs (pipeline) [v1]
The full list of sourced jobs.

- **Layout:** dense, sortable table (collapses to cards when narrow). Columns:
  company, role, **score chip**, stage pill, source, posted/seen date, comp, actions.
- **Filters/segments:** by stage (Qualified / Applied / Interviewing / Skip /
  Archived), by source, by score band; search box; sort by score/date.
- **Row actions:** open detail, generate documents, change stage, set follow-up,
  archive (with undo). Bulk select for archive/stage changes.
- **Provisional badge:** roles scored from a snippet only show a "Verify JD" badge
  (ties to the documented two-phase evaluation direction).
- **States:** empty (no jobs yet → "Find jobs" CTA); filtered-empty ("No jobs match
  these filters" + clear); loading (skeleton rows); error banner.
- **Reasoning:** the operational core; table density suits scanning many roles, while
  card collapse keeps it usable on small windows.

### 8.3 Job detail [v1]
Everything about one role.

- **Header:** company + role, score chip with band, stage pill, source link ("View
  original posting"), comp, location/remote, posted/seen dates.
- **Score rationale:** the honest 1–2 sentence rationale (biggest plus + biggest risk)
  and, when available, the breakdown by rubric component.
- **Job description:** the captured JD (with "snippet only — verify" note when
  provisional).
- **Documents:** resume + cover letter (PDF primary, DOCX secondary) as openable
  links; "Generate documents" button when none exist (opens the §6.5 working pattern);
  regenerate option.
- **Actions:** change stage (with the required notes + next-follow-up date, except
  "Lost"/skip), set/adjust follow-up date, archive.
- **Activity timeline:** status changes and document events, timestamped.
- **States:** loading; generating (working pattern inline); generation failed (cause +
  retry); archived (read-only with restore).
- **Reasoning:** consolidates evaluate → prepare → act → track for a single role; the
  rationale + risks make the recommendation trustworthy.

### 8.4 Find Jobs (run the Scout) [v1]
- **Entry:** explanation of what sourcing does (searches compliant job boards, scores
  against your profile) + a "Find jobs" primary button. Optional scope controls
  (collapsed advanced): date window (last 24h / 7d), sources, target titles —
  defaulted sensibly.
- **Running:** the §6.5 "Claude is working" pattern with live status ("Searching
  RemoteOK…", "Scoring 38 roles…").
- **Results:** a summary ("Found 12 new roles — 5 look like a strong fit") + a list of
  the new qualified roles with score chips and a "Review in Jobs" CTA. New roles also
  appear in the pipeline.
- **States:** first run (explainer emphasized); no new results ("No new roles since
  last time — try widening the date range" + control); partial (some sources failed,
  named); failed (cause + retry).
- **Reasoning:** sourcing is an intentional, user-triggered action (ToS-safe, never
  auto-submitting), so it gets its own clear screen rather than running invisibly.

### 8.5 Generate documents (flow, not a separate nav item) [v1]
Triggered from a job's detail or row. Uses the §6.5 working pattern: "Reading the full
job description… Tailoring your resume… Writing your cover letter…" then a results
state linking the generated PDF + DOCX, with a "Open" and "Regenerate" action and a
one-line note on what was tailored. Failure states explain cause and offer retry.

### 8.6 Resume [P2 area; v1 entry point]
- **v1:** the Resume sidebar item shows the user's current/base resume (from onboarding
  import or the generated template) and links to per-job tailored documents. A clear
  "Coming soon" affordance for the full builder is acceptable in v1 if the deep flows
  aren't built.
- **P2:** the full resume experience (§9).

---

## 9. Resume onboarding & builder [P2] (documented for cohesion)

Two guided paths, both ending in a resume that uses the cleaned-up template.

### 9.1 Import & optimize [P2]
- Upload an existing resume (PDF/DOCX) → the app extracts content → a guided review
  shows parsed sections the user confirms/edits → Claude optimizes wording and
  structure against the user's target roles, truthfully (no invented facts) → preview
  → save as the base resume. Tailoring per job then reuses this.

### 9.2 Build from scratch [P2]
- A multi-step guided form (contact → experience → skills → education →
  certifications), each step with examples and helper text, progress saved as they go →
  Claude assembles a strong first resume from their inputs → preview → save.

### 9.3 Shared
- **Live preview** of the templated resume; **template** is the current polished
  design with the **fixed header layout** (location/email/GitHub stacked left,
  phone/LinkedIn right — no orphaned link). For desktop, the template is rendered as
  **HTML/CSS** and exported to PDF via the app (no external office software). DOCX
  export remains available.
- States: parsing (working pattern), parse failed (manual entry fallback), preview,
  saved.

---

## 10. Settings [v1]

Grouped, scannable, advanced options collapsed.

- **Workspace:** current folder path, "Open folder," "Change folder…" (with
  move/relink guidance), data export ("Export all my data" → a zip), and a clear note
  that everything is local.
- **Claude connection:** status, "Reconnect/Sign in again," "Re-run setup check," and a
  plain explanation of the subscription model. A **Setup health** panel re-runs the
  prerequisite checks (Claude installed / signed in / workspace writable) with
  green/amber rows and fix buttons.
- **Job search:** daily goal, default sources, default date window, target titles /
  exclusions, scoring preferences (kept simple; advanced collapsed).
- **Appearance:** theme (System / Light / Dark).
- **Notifications:** OS notification toggles for long-run completions and follow-up
  reminders.
- **About:** version, "Check for updates," open-source repo link, license, and credits.

**Reasoning:** Settings is also the **repair surface** — when something breaks, "Setup
health" is the one place that diagnoses and fixes prerequisites.

---

## 11. Error & edge-case catalog

Every error states **what happened**, **why (plain language)**, and **the one fix**.

| Situation | Where | Message + fix |
|---|---|---|
| Claude not installed | onboarding / connection pill | "Claude isn't installed yet." → "Install Claude" (guided) |
| Claude not signed in | anywhere AI is used | "You're not signed in to Claude." → "Sign in" |
| Claude login expired | connection pill (amber) | "Claude needs you to sign in again." → "Reconnect" |
| Subscription inactive / API-key-only env | connection / verify | Explain Pro/Max recommended + link; offer to continue if possible |
| Workspace folder missing/moved | launch | "We can't find your JobHQ folder." → "Locate it" / "Choose a new one" |
| Folder not writable | workspace step / launch | "JobHQ can't save to this folder." → "Choose another" |
| Sourcing found nothing | Find Jobs results | "No new roles since last time." → widen date range / sources |
| Some sources failed | Find Jobs (partial) | name failed sources, keep good results, "Try again" |
| Document generation failed | Job detail | cause (e.g. JD couldn't be read) + "Try again" |
| Offline | sign-in / sourcing | "You're offline. Connect to the internet to continue." |
| Claude run canceled | working pattern | "Stopped. No changes were made." |

Full-screen blocking errors are reserved for missing core prerequisites (no Claude, no
workspace). Everything else is an inline banner or toast so the user keeps context.

---

## 12. Architecture context (for designers & engineers)

This UX assumes the following foundation. Designers don't need to render these, but the
UX is shaped by them.

- **Electron** desktop app. **Main process (Node)** owns the filesystem (scoped to the
  workspace folder), the local **SQLite** database, and the **Claude driver**; it
  enforces directory scoping and detects/manages the Claude connection. **Renderer
  (React)** is the UI (the existing Next.js app, served locally inside Electron;
  existing API routes and deterministic libraries are reused — only the UI layer is
  redesigned).
- **AI engine:** Claude Code running on the user's **own Pro/Max subscription** (no API
  keys, no per-token cost). Bundled into the app: the resume-writer skill, the
  job-matching/scoring logic, and the scout/worker playbooks (moved out of user-level
  `~/.claude`). The app spawns Claude via portable Node calls (no shell-specific
  `unset`/`$()` so Windows works).
- **PDF export:** uses Electron's built-in Chromium (`printToPDF`) to render the
  HTML/CSS resume template — **no LibreOffice dependency**. DOCX export via the `docx`
  library.
- **Distribution:** open-source repo; signed installers (Windows `.exe`/`.msi`, Mac
  `.dmg`) via electron-builder. Each user runs on their own subscription at their own
  discretion (same posture as using Claude Code by hand).
- **No JobHQ server / no JobHQ account.** All data is local under the workspace folder.

---

## 13. Phase summary

**v1 (foundation build):** Electron shell + installer; onboarding (Welcome, Connect
Claude, Workspace, Basics [lite], Ready); Today; Jobs; Job detail; Find Jobs; Generate
flow; Settings (incl. Setup health); all global states; portable paths; bundled Claude
assets; HTML→PDF resume export; fixed resume header.

**Phase 2:** full Resume area (import-&-optimize, build-from-scratch), full guided
profile intake, deeper scoring/two-phase-evaluation UI, optional analytics/stats.

**Later / out of scope now:** multi-user/multi-profile, hosted/multi-tenant, the
Phase-3 "Watcher" (inbox/calendar automation).

---

## 14. Handoff notes for Claude Design

- Produce a **cohesive component system** first (tokens + the §3.4 kit in light & dark),
  then compose the screens from it.
- Prioritize the **v1 screens** (§7, §8, §10) and the two signature patterns: the
  **Connect-Claude wizard** (§7.2) and the **"Claude is working" panel** (§6.5) — these
  define whether the app feels foolproof and calm.
- Build on **shadcn/ui** where possible (the existing stack), so generated UI maps to
  shippable components. After the new system exists in the repo, run **/design-sync**
  to push it back for future sessions (deferred until then — there is no design system
  to sync today).
- Honor the principles in §2, the professional-neutral aesthetic in §3, and the
  "always show the next step" / "honest async" behaviors throughout.

---

## 15. Open questions (resolve during design/plan)

1. **Claude install automation depth:** how fully can the app auto-install Claude Code
   per OS vs. guided-manual? Affects §7.2 fidelity. (Engineering spike.)
2. **Subscription detection:** can the app reliably detect Pro/Max vs API-key-only to
   tailor §7.2 messaging?
3. **Renderer packaging:** confirm running the existing Next.js app embedded in
   Electron vs. migrating the renderer to Vite (reuse vs. cleanliness trade-off).
4. **Resume template port:** confirm moving the resume template from the docx generator
   to an HTML/CSS template rendered via `printToPDF` (needed to drop LibreOffice).
5. **Onboarding "Basics" depth in v1-lite:** exact fields required for scoring vs.
   deferred to the P2 intake.

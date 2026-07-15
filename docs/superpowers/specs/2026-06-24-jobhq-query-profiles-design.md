# JobHQ — Query Profiles Design

**Status:** Approved (decisions locked 2026-06-24) → input to build + Claude Design
**Extends:** `2026-06-24-jobhq-desktop-ux-design.md`

## Problem

A single global search profile (one `searches.json` + one `career-profile.md`) forces
every user into one broad keyword set. Real job seekers have **multiple career
directions** — e.g. "happy to return to legal roles, but also open to non-law" — that
each want their own targeted search, résumé, and pipeline. One broad profile produces
noisy, off-target results.

## Solution

A **Query Profile** is a reusable, self-contained search identity: a specific résumé,
skill set, career direction, and search criteria. The user picks which profile to run,
and the Scout searches with *that* profile's targeted criteria. Profiles are created at
onboarding (first one) and any time after. All data stays local.

## Locked decisions (2026-06-24)

1. **Per-profile pipelines with an "All" view.** Each job belongs to the profile that
   sourced it (`job.profile_id`). Today/Jobs default to the **active** profile; an
   **"All profiles"** toggle shows everything.
2. **LinkedIn via PDF export or paste — never scraping** (ToS). The user uploads their
   LinkedIn "Save to PDF" export or pastes the text; Claude reads it locally.
3. **Full feature in this build:** model + switcher + Scout wiring + onboarding
   first-profile + Queries screen with create/edit/**AI-generate-résumé**.

## Data model (local SQLite)

New `profiles` table:
- `id` (PRF-xxx), `name` (e.g. "Legal", "Frontend/AI"), `career_direction` (short
  summary), `base_resume_path` (this profile's tailored résumé under the workspace),
  `skills` (text), `criteria` (JSON: `queries`, `keywordsAny`, `roleIncludes`,
  `excludeTitles`, `lanes`, `compMin`, `locations`, `remote`, `scoringNotes`),
  `is_active` (bool), `created_at`, `updated_at`, `archived`/`archived_at`.

Changes:
- `jobs.profile_id` (FK → profiles). Migration assigns all existing jobs to a seeded
  **default profile** ("My Search") built from the current `searches.json` +
  `career-profile.md`, so nothing is orphaned.
- Active profile id stored in `settings`.
- Documents/applications stay per-job and inherit the profile via the job.

## How it threads through the system

- **Onboarding → Create first query:** upload résumé (PDF/DOCX) + LinkedIn (PDF/paste)
  → Claude extracts skills + career direction and **derives criteria** (titles,
  keywords, lanes, comp, location) → creates profile #1 with that résumé as its base.
- **Scout** runs against the **active profile's** `criteria` and scores against its
  résumé/skills — replacing the global `searches.json` + `career-profile.md` as the
  source of truth. New jobs are written with `profile_id` = active profile.
- **Worker** tailors résumés/covers from the **active profile's** `base_resume`.
- **Today / Jobs** scope to the active profile (with the All toggle).

## UI surfaces

- **Profile switcher** in the app shell ("Run as: Legal ▾") — switches active profile;
  visible context for every AI action.
- **Queries screen** (`/queries`, new nav item): list profiles (active indicator, job
  counts), create / edit / duplicate / archive, "Run this query" (sets active + opens
  Find Jobs).
- **Create / Edit query flow:**
  - Choose a base résumé: **upload an existing one**, OR **have Claude generate a
    targeted résumé** — guided section-by-section via the résumé-writer skill, optimized
    with the niche's keywords.
  - Add LinkedIn (PDF/paste, optional).
  - Claude **derives the search criteria**; the user reviews/edits (titles, keywords,
    exclusions, comp, location, lanes) before saving.
  - Name the profile + career direction; save.
- **Onboarding "Your basics"** becomes **"Create your first query"** using the same
  create flow (résumé + LinkedIn → AI-derived criteria), minimized for first-run.

## Build approach (hybrid)

- **Claude Design:** the visually rich / novel surfaces — Job detail, Find Jobs running
  state, and the Create-query flow.
- **Direct build:** data model, Scout/Worker rewire, profile switcher, Queries list,
  Jobs table, Settings, onboarding wiring.
- AI-triggered flows (sourcing, generation, criteria derivation, AI résumé gen) wire to
  the **existing Claude Code shell-out** for now; they get cleaned up behind the Electron
  Claude driver in the desktop-runtime phase (C/D).

## Out of scope (later)

- Multi-user / multi-tenant (still single local user, but now multi-profile).
- Cross-profile dedup tuning and per-profile analytics.

# JobHQ — Backlog (future enhancements, not scheduled)

Ideas worth doing later. Nothing here is committed work — just captured so it
isn't lost. Each gets a real spec/plan before it's built.

---

## Multi-user onboarding & configurable evaluation standards
**Why:** Today JobHQ is single-user. The scoring rubric, target keywords,
lanes, deal-breakers, and "what's a good fit" are hard-coded in
`scout/scout-playbook.md` + `scout/searches.json` and reflect the user's specific
background. To use this for **other people**, all of that has to become per-user
configuration captured up front.

**What it would include:**
- **Onboarding wizard** — walks a new user through establishing their evaluation
  standards: target roles/titles, seniority, lanes (e.g., frontend vs. AI vs.
  data), location/remote rules, comp floor, and hard deal-breakers.
- **Profile/criteria config** — a structured per-user record (the equivalent of
  `career-profile.md` + the rubric + `searches.json`) that the Scout reads, so
  scoring is personalized rather than hard-coded.
- **Keyword & preference management UI** — define/edit `queries`, `keywordsAny`,
  dream companies, and industry-specific criteria without editing files.
- **Industry presets** — starter rubrics/keyword sets per field (e.g., frontend,
  data, design, PM) so onboarding isn't from scratch.
- **Per-user data isolation** — separate `jobs.db` (or a `user_id` dimension),
  separate `applications/` trees, separate API keys.
- **Settings UI** for the daily goal, sources, and the scoring weights.

**Rough shape:** an onboarding flow + a settings/config area in the app, backed
by a per-user `criteria` table the Scout consumes in place of the hard-coded
playbook rubric. Likely also a hosted/multi-tenant deployment story (currently
local-only), which reopens the §13 compliance questions (per-token API vs.
subscription) for a service that serves others.

**Status:** documented only — do **not** build yet (owner decision, 2026-06-23).

---

## Two-phase evaluation: snippet triage → full-JD confirm (AGREED direction)
**Why:** Scoring currently happens once, at source time, on whatever JD we have —
which for Adzuna is a ~500-char snippet. Snippets hide seniority/years, so roles
over-qualify (from real runs: Company A 82→52, Company B 70→56 once the full JD
was read). We mitigate with a ≤75 snippet cap, but that's a band-aid.

**The agreed design (correct):** make evaluation an explicit **two-phase**
workflow, combining ALL available info rather than treating snippet and full JD
as separate paths:
- **Phase 1 — broad triage (cheap):** score the whole sweep (~200 roles) on the
  snippet/structured fields. Output = *provisional* candidates. Mark them
  `provisional` (don't fetch full JDs for all 200 — too many web calls + 403s).
- **Phase 2 — deep confirm (per shortlist role):** for each qualified role, fetch
  the full JD and **re-score using snippet + full JD + structured fields
  together**, then mark `confirmed`. This is where depth/seniority deal-breakers
  get caught before generating docs or applying.

**Implementation sketch:** add `jd_source` (snippet|full) + `evaluation`
(provisional|confirmed) columns; a `confirm` step/CLI that enriches + re-scores;
UI badge "JD: snippet only — verify"; never treat a `provisional` role as
apply-ready. Throughput, not principle, is why Phase 2 is shortlist-only.

## Adzuna full-JD fetch is unreliable (`/land/` 403)
**Finding (2026-06-23):** Adzuna `/land/ad/...` tracking URLs return **403** to
automated fetch (anti-bot); `/details/...` URLs work, as do Greenhouse/Lever/
JSearch (full JD inline). So the "fetch full JD for Adzuna" step often can't run.
**Implication:** Adzuna `/land/` roles stay snippet-only/provisional; the apply
link still opens in a browser for manual review. **Options:** prefer full-JD
sources; de-prioritize Adzuna `/land/` roles; or capture Adzuna's raw employer
`redirect_url` if/when the API exposes a fetchable one.

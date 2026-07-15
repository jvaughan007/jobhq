@AGENTS.md

# JobHQ — operating guide for Claude Code

JobHQ is a local, single-user job-search command center. **The app is 100%
deterministic and must never call a model or a paid API.** All AI work happens in
Claude Code (the Scout and the Worker) on the user's subscription. See `README.md`
for the full picture and `docs/superpowers/specs/2026-06-20-jobhq-design.md` for
the design + §13 compliance rules.

## The three actors
- **Scout** (you, when asked to source) — `scout/scout-playbook.md`: read Gmail
  job alerts, score roles, write them via `scout/jobhq-add.mjs`.
- **App** — Next.js + SQLite (`src/`). Deterministic only. No AI, no network AI.
- **Worker** (you, when asked to generate) — `scripts/process-queue.md`: drain the
  generation queue, build résumé + cover via the `resume-writer` skill into
  `applications/<company>/`, record with `scripts/queue-cli.mjs`.

## How to run each action
- **Source jobs:** follow `scout/scout-playbook.md`. Gmail is read-only — never
  attempt to label/modify Gmail; dedupe is handled by `jobhq-add.mjs`.
- **Generate docs:** follow `scripts/process-queue.md`. Use the `resume-writer`
  skill for résumés; write cover letters in the user's voice (no em-dashes, humanized
  per the resume-writer honesty rules). Never fabricate experience.
- **Never auto-submit applications** and **never auto-send email** — drafts only.

## Conventions (match these)
- Stack: Next.js 16 + React 19 + Tailwind v4 + Drizzle/better-sqlite3 + Vitest.
- Dev server: `npm run dev` on **port 3200**. DB: `data/jobs.db` (override with
  `DATABASE_PATH`). Migrations via `npm run db:generate` / `npm run db:migrate`.
- IDs are text + sequences (`JOB-001`, etc.) — use `nextId()` in `src/lib/ids.ts`
  (and the mirrored logic in `scout/jobhq-add.mjs`).
- Pure logic (scoring, streak, ghost-risk) lives in `src/lib/*.ts` and is
  unit-tested; never inline `Date.now()` in pure functions — pass `now` in.
- Stages: `sourced, qualified, skip, applied, interview, offer, rejected, closed`.
  Step keys: `review_fit, generate_docs, review_docs, fill_application, submit,
  set_followup`.

## Required user-level dependencies
- `resume-writer` skill (`~/.claude/skills/resume-writer/`) and its
  `assets/career-profile.md` (truth source). `career-job-matcher` agent (scoring
  philosophy). See `docs/CLAUDE-DEPENDENCIES.md`.

## Before claiming a change works
Run `npm test` (all suites must pass) and `npm run build` (must compile). For UI,
start the server and verify the route actually renders. Commit per logical change.

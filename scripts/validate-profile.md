# Validate the career profile (one-time reconciliation)

You are validating the JobHQ user's career profile so that generated résumés
and job scoring rest on accurate, current facts. Run from the JobHQ repo root.
This is a read-compare-update task — no job sourcing, no document generation.

## 1. Load both sources
- `profile/career-profile.md` — contains the user's onboarding answers, their
  résumé (a "Resume (extracted from …)" section, or a pointer to the stored
  file at `profile/resume/` — read that file directly if so), their structured
  work history (if they had no résumé), and (if imported) a "LinkedIn profile
  (imported …)" section — captured from their own browser or uploaded as a LinkedIn PDF export.
- If there is no LinkedIn section, say so and stop — there is nothing to
  reconcile yet.

## 2. Compare résumé vs LinkedIn snapshot
Field by field, compare the résumé content against the imported LinkedIn
text: job titles, employers, date ranges, role descriptions, skills, education,
certifications. LinkedIn is usually the more recently updated source; the
résumé is usually the more precisely worded one. Neither is automatically
right.

## 3. Reconcile — honestly
- Where the two agree, keep the structured sections of `career-profile.md`
  consistent with them.
- Where they disagree (a newer title on LinkedIn, a role missing from one
  side, different date ranges), list each discrepancy clearly and apply the
  most plausible current fact to the structured sections (Contact / Target /
  Summary / Experience / Skills / Education). Note anything you changed.
- NEVER invent facts to fill a gap. If something can't be resolved from the
  two sources, flag it as a question for the user instead of guessing.
- Keep the raw "Resume (extracted from …)" and "LinkedIn profile (imported …)"
  sections intact at the bottom of the file — they are the evidence trail.

## 4. Close out
Print: (a) the discrepancies found, (b) what you updated, (c) any open
questions the user should answer by editing `profile/career-profile.md`.
This validation is designed to run ONCE per snapshot — after a monthly
LinkedIn refresh, the user can run it again.

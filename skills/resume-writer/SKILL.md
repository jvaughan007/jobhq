---
name: resume-writer
description: Generate a tailored, ATS-friendly .docx resume for the JobHQ user that matches the house visual template and is honestly tailored to a target job description. Use this skill whenever the user asks to "write a resume," "tailor a resume," "make a new resume for [job/company]," wants a .docx version of their resume for a specific role, or shares a job description and asks for an application doc — even if they don't explicitly say the word "resume." Also use when they ask to "update," "refresh," or "redo" their resume, or when a job posting (URL or .docx/.pdf path) is shared with no further instruction.
---

# Resume Writer

This skill turns a target job description into a tailored, single-page-ish
.docx resume that matches the JobHQ house visual template and uses **only**
truthful experience drawn from the user's career profile.

It ships with (and is installed by) JobHQ; the JobHQ Worker invokes it through
`scripts/render-resume.sh` in the JobHQ repo. It also works standalone in any
Claude Code session.

## What this skill does

1. Reads the target job description (file path or pasted text).
2. Loads the user's master career profile (see "Career profile" below).
3. Maps job-description keywords/requirements to the user's real experience.
4. Generates a `.docx` using `scripts/generate-resume.js` that mirrors the
   visual template (header rule, two-column contact, smallcaps section
   headings, skills table with no visible borders, dated experience entries).
5. Names the file `<FirstLast>Resume_<RoleOrCompanySlug>.docx` (or the path
   the caller specifies — JobHQ's Worker passes an explicit output path).

## Career profile (the truth source)

Load, in order of preference:
1. `profile/career-profile.md` inside the JobHQ repo (written by JobHQ's
   onboarding from the user's uploaded résumé / work history / LinkedIn import).
2. `assets/career-profile.md` inside this skill (if the user maintains one).

If neither exists, stop and ask the user to complete JobHQ onboarding (or
provide their career history) — a resume must never be written from guesses.

## Honesty rules (non-negotiable)

**Do not fabricate experience.** That means:

- Do not invent jobs, employers, titles, dates, technologies, or projects.
- Do not invent specific metrics ($X revenue, Y% improvement). Only reuse
  metrics that appear in the career profile — those are the user's own,
  previously published numbers.
- You may *re-frame* and *re-order* real experience to match the JD
  (e.g., emphasizing ownership for senior roles, or a specific stack for
  specialist roles).
- You may *update* wording to use the JD's exact terminology *only when the
  user genuinely has that skill* (e.g., calling React work "client-side
  application development" when the JD uses that phrase).

When in doubt, frame transferable skills rather than invent direct ones, and
surface the ambiguity to the user before generating the file.

## Workflow

### 1. Capture the JD
If given a path, convert/read it (e.g. `pandoc "<path>" -o /tmp/jd.md` for
.docx). If pasted, save to `/tmp/jd.md`. If a URL, fetch the page text.

### 2. Extract requirements
From the JD, list: **must-have skills**, **domain signals**, **role flavor**
(seniority, specialization), **soft/culture signals**, and **headline
keywords** for the title line.

### 3. Load the career profile
See "Career profile" above. It contains contact details, the truthful jobs
list with reusable bullets and metrics, a categorized skills inventory, and
education/certifications.

### 4. Decide ordering and framing
- The headline (Line 1) should echo the JD role (e.g., `SENIOR PARALEGAL`).
- The subtitle (Line 2) lists 2–4 of the most relevant skills from the JD
  that the user actually has.
- The summary opens with years of experience, then weaves in 3–4 of the JD's
  must-have signals.
- The skills table re-orders categories so the JD's top requirements appear
  first within each row.
- Experience bullets: keep the user's real bullets, but pick/edit the ones
  whose framing best matches the JD. Do not invent new bullets that aren't
  grounded in the profile.
- Lead the experience section with the role most relevant to this JD.

### 5. Generate the .docx
Write a JSON config following the schema in
`references/template-structure.md`, then run:
```bash
node <this-skill>/scripts/generate-resume.js --config <config.json> --out "<output>.docx"
```
(Inside JobHQ, always go through `bash scripts/render-resume.sh` instead —
it locates this skill and sets up module resolution.)

### 6. Confirm and deliver
Tell the user the exact output path and summarize the framing choices you
made (headline, top skills surfaced, experience ordering).

## References

- `references/template-structure.md` — visual template spec + config schema.
- `scripts/generate-resume.js` — the resume .docx generator.
- `scripts/generate-cover-letter.js` — a T-style cover-letter generator
  (JobHQ's Worker uses the repo's narrative cover generator instead; this one
  is available for standalone use).

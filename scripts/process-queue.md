# Process the generation queue (Worker playbook)

You are the JobHQ document Worker (Claude Code, on the user's subscription). For
each queued job, produce a **polished** résumé + cover letter using the
résumé-writer generators via the wrapper scripts below. **Truthful content only**
— `career-profile.md` is the single source of truth; never invent employers,
titles, dates, metrics, or skills.

Run everything from the JobHQ repo root.

## 0. Auth note
If you ever see "Invalid API key", a stray env key is set. Run with it unset:
`(unset ANTHROPIC_API_KEY; claude -p "$(cat scripts/process-queue.md)")`. The
app's Generate button already wraps the command this way.

## 1. Read the queue
```
node scripts/queue-cli.mjs list-pending
```
Each row: `id` (GQ-xxx), `job_id`, `type` (resume|cover|both), `company`, `role`,
`url`, `jd_text`. If empty, print "queue empty" and stop.

## 2. Get the FULL job description (important for tailoring)
- Start from `jd_text`.
- **If `jd_text` is short (< ~800 chars) OR the role's source is Adzuna**
  (Adzuna returns only a snippet), fetch the full posting from `url` with WebFetch
  and use that as the JD. If an Adzuna `…/land/ad/…` URL bounces to the employer
  site, follow the one redirect.
- Load the truth source: `profile/career-profile.md` (created by onboarding);
  fall back to `~/.claude/skills/resume-writer/assets/career-profile.md` if the
  repo-local file doesn't exist. If neither exists, fail the queue item with
  "career profile missing — complete onboarding" and stop.
- If the career profile points at a stored résumé file instead of containing
  extracted text (a "Resume file (uploaded …)" section), Read that file at
  `profile/resume/` directly — it is the résumé source of truth.
  Take the user's **name and contact details** (phone, email, LinkedIn, GitHub)
  from its contact section — never hardcode or invent them. Derive
  `<FirstLast>` (the user's name with spaces removed) for the file names below.

## 2b. Compute the per-job folder
Each listing gets its own folder: `applications/<Company>/<Job Title>/` (so
multiple roles at the same company never collide). Get the exact, filesystem-safe
path with the helper — do not build it by hand:
```
DIR=$(node scripts/job-dir.mjs "<company>" "<role>")    # e.g. applications/Acme/Senior Frontend Engineer
mkdir -p "$DIR"
```
Use `"$DIR"` for every file below (configs, résumé, cover).

## 3. Build the tailored résumé config
Write `"$DIR/resume-config.json"` using the résumé-writer schema:
`contact`, `headline{title,subtitle}`, `summary`, `skills[{label,value}]`,
`experience[{company,location,dates,title,description,bullets}]`, `education`,
`certifications`. Tailor the headline/subtitle/summary, skill ordering, and which
bullets to surface to **this** JD — drawing only on real experience from
`career-profile.md`. Honesty rules apply (no invented metrics/skills; reuse the
blessed metrics). Aim for ≤2 pages. Bullets may use `**bold**` lead-ins sparingly.
The `contact` block must include the user's LinkedIn as `rightSecondary`
(`{"label","url"}`) and their GitHub as `github` (`{"label","url"}`), both taken
from `career-profile.md`.

## 4. Render the résumé — REQUIRED polished path
```
bash scripts/render-resume.sh "$DIR/resume-config.json" "$DIR/<FirstLast>-<Company>-Resume.docx"
```
This produces the `.docx` **and** `.pdf`. The wrapper prefers the
**resume-writer skill** (`~/.claude/skills/resume-writer`, or
`RESUME_WRITER_DIR`) — the primary, highest-quality template (header rule,
small-caps headings, borderless skills table) — and falls back to the bundled
generator only when the skill isn't installed. **Never hand-write a .docx**,
and never call a generator directly — only through the wrapper.

## 5. Build + render the cover letter (narrative format)
Write `"$DIR/cover-config.json"`:
```
{
  "name": "<user's full name>",
  "date": "<Month D, YYYY>",
  "salutation": "Dear <Company> Hiring Team,",
  "signOff": "Best regards,",
  "signature": "<user's full name>",
  "contact": {
    "phone": "<from career-profile.md>",
    "email": "<from career-profile.md>",
    "linkedin": {"label":"<their-linkedin>","url":"https://<their-linkedin>"},
    "github": {"label":"<their-github>","url":"https://<their-github>"}
  },
  "paragraphs": ["...3-4 tailored paragraphs..."]
}
```
Humanized: **no em-dashes**, written in the user's voice (grounded in
`career-profile.md`), specific to this company/role (cite something real from
the JD), ~one page, truthful.
```
bash scripts/render-cover.sh "$DIR/cover-config.json" "$DIR/<FirstLast>-<Company>-Cover.docx"
```

## 6. Record completion (deterministic)
Record **both the PDF and the DOCX** (PDF first — it renders identically in every
app; the DOCX can look off in Word/Pages/Google-Docs imports because of the
template's borderless tables + tab stops).
```
node scripts/queue-cli.mjs complete <GQ-id> \
  --paths "$DIR/<FirstLast>-<Company>-Resume.pdf,$DIR/<FirstLast>-<Company>-Cover.pdf,$DIR/<FirstLast>-<Company>-Resume.docx,$DIR/<FirstLast>-<Company>-Cover.docx" \
  --kinds "resume,cover,resume,cover"
```
On failure: `node scripts/queue-cli.mjs fail <GQ-id> --error "<reason>"` and continue.

## 7. Close out
Print which jobs got docs and their paths. The app shows them as openable links on
each job's detail page. Spot-check against `docs/MATCH-QUALITY-RUBRIC.md` Part 2.

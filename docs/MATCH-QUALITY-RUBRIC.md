# JobHQ — Match & Output Quality Rubric

A consistent framework for judging two things:
1. **Match quality** — is a sourced/scored role actually a good fit, and did the
   Scout score it correctly?
2. **Application-materials quality** — are the generated résumé and cover letter
   good enough to submit?

Use this during QA and when spot-checking the Scout/Worker. Keep it honest — the
goal is interviews, not a full pipeline.

---

## Part 1 — Match Quality Rubric

Score each role on these dimensions, then sanity-check the Scout's 0–100 against
your own read.

| # | Dimension | What "good" looks like | Weight |
|---|---|---|---|
| 1 | **Lane fit** | Clearly matches the user's primary lane (e.g., React/TS/Next) **or** AI lane (LLM apps, agents, prompt eng, automation). | ★★★ |
| 2 | **AI/agentic relevance** | Genuine LLM/agent/AI-product work (the user's differentiator). Bonus, not required. | ★★ |
| 3 | **Seniority fit** | Mid–senior IC. Not Staff/Principal, not 8+ yrs required, not pure-junior. | ★★ |
| 4 | **Location / remote** | Remote-US, or onsite within the user's acceptable onsite area. | ★★★ |
| 5 | **Comp** | ~$100k+ (or clearly could be). | ★ |
| 6 | **Legitimacy** | Real, active role — low ghost-job risk, named company, dated recently. | ★★ |
| 7 | **JD clarity** | Specific responsibilities + stack, not vague boilerplate. | ★ |

### Score bands (should align with the Scout)
- **80–100 — Strong apply:** hits lane fit + remote + seniority, ideally AI bonus.
- **75–79 — Apply / light stretch:** good fit with one soft gap (e.g., senior comp band, location TBD).
- **Below 75:** filtered out of results entirely (kept only for dedup).
- **50–64 — Borderline:** real but meaningful gaps; usually skip unless slow week.
- **<50 — Skip:** wrong lane, wrong seniority, onsite-out-of-area, or a deal-breaker.

### Red-flag checklist (any one caps the score low / → skip)
- [ ] Onsite required outside the user's acceptable onsite area (and not remote).
- [ ] Requires **7+ yrs**, or **expert / "Architect" / deep-specialist** mastery of a specific stack beyond the user's ~5 yrs *using* it (keyword familiarity ≠ a decade of specialization). The AI lane does **not** offset this.
- [ ] **Scored ≥80 from an Adzuna/short snippet** without the full JD — snippets hide seniority/years; fetch the full posting or **cap at ~75** (still qualified). Don't bury a real match below the qualify line just for being a snippet; just don't let a snippet produce a false 80+ "strong apply."
- [ ] Core skill the user lacks is mandatory (Java/Spring-only, ML research/PhD, native mobile lead, security clearance).
- [ ] Ghost-job signals: reposted many times, open 120+ days, "always hiring," staffing-agency/W2-only churn.
- [ ] Vague JD with no real stack or responsibilities.
- [ ] Comp clearly far below ~$100k for the level.

### Calibration check (did the Scout score it right?)
For a sample of ~5 roles, ask:
- **False positive?** Scored ≥75 but you'd skip it → note why; tighten `keywordsAny` or the rubric in `scout/scout-playbook.md`.
- **False negative?** Scored <75 (skip) but it's actually great → note why; the lane definitions or deal-breakers may be too strict.
- **Rationale accuracy:** does the one-line "Why" name a real plus *and* a real risk? It should never be pure hype.

**Match-QA pass criteria:** in a sample of 10, ≤1 false positive and ≤1 false
negative, and every "Why" is truthful. Otherwise, adjust the config/rubric.

---

## Part 2 — Application-Materials Quality Rubric

Run this on every generated résumé + cover letter before submitting.

### Résumé (ATS-tailored)
| # | Criterion | Pass = |
|---|---|---|
| 1 | **Truthful** | Zero fabricated employers, titles, dates, metrics, or skills. Only real experience from `career-profile.md`. **Hard gate.** |
| 2 | **JD-tailored** | The role's key terms/skills that the user genuinely has appear naturally (stack, domain). |
| 3 | **ATS-clean** | Standard headings, no text-in-images, parseable; the exact role title echoed where honest. |
| 4 | **Relevant ordering** | Most role-relevant experience surfaced first; irrelevant detail trimmed. |
| 5 | **Formatting** | Matches the user's template; 1–2 pages; no entry split awkwardly across a page. |
| 6 | **Correct contacts** | Matches the contact details from `career-profile.md`. |
| 7 | **No AI tells** | No em-dashes, no templated "Verb phrase — result" uniformity, natural cadence. |

### Cover letter
| # | Criterion | Pass = |
|---|---|---|
| 1 | **Truthful** | No invented experience or claims. **Hard gate.** |
| 2 | **Company/role-specific** | Names the company/role and references something real from *this* JD — not generic. |
| 3 | **JD-grounded** | Draws on the actual job description (so a thin/snippet JD must be enriched — see note). |
| 4 | **Right angle** | Leads with the user's strongest hook for *this* role (frontend craft vs. AI/LLM edge). |
| 5 | **Human voice** | Sounds like the user; no em-dashes, no AI-isms, conversational-professional. |
| 6 | **Concise** | ~250–400 words / one page. |
| 7 | **Clean to submit** | No placeholders, correct names, ready to paste. |

### Verdict (per role)
- **Ready to submit** — all hard gates pass; ≤1 minor nit.
- **Needs a quick edit** — solid but 1–2 fixable issues (note them).
- **Regenerate / reject** — a hard gate fails (fabrication) or it's generic.

### Known input caveat (affects cover-letter QA)
Some sources return only a **short JD snippet** (notably **Adzuna**, ~500 chars).
A cover letter written from a snippet will read thin. For snippet-only roles, the
Worker should fetch the full posting from the URL before writing — otherwise mark
the cover letter **Needs edit** until the full JD is used. Full-JD sources
(Greenhouse, Lever, JSearch) don't have this problem.

---

## How to run a QA pass (quick)
1. Pick 5–10 recent qualified roles (`/jobs`).
2. **Part 1:** for each, agree/disagree with the score; tally false pos/neg; note any "Why" that overstates.
3. Generate docs for 2–3; **Part 2:** grade résumé + cover.
4. Log issues → adjust `scout/searches.json` (relevance) or `scout/scout-playbook.md`
   (rubric) for matching; flag Worker/skill issues for materials.

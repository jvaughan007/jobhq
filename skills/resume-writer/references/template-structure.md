# Template structure & generator config

This document describes the house resume template and the JSON schema `scripts/generate-resume.js` expects.

## Visual spec

- **Page:** Letter, 1" margins.
- **Default font:** Arial 11pt.
- **Header block:**
  - Name in centered small-caps title (Arial bold, ~22pt), underlined by a horizontal rule.
  - Two-column row: left column has location (line 1) and email (line 2, hyperlink); right column has phone (line 1) and GitHub or LinkedIn URL (line 2, hyperlink).
- **Headline block (centered):**
  - Line 1: Role title in bold smallcaps (~14pt).
  - Line 2: Subtitle in bold (~12pt). May include `|` separators for tech stacks.
- **Summary paragraph:** Justified, full-width, no highlighting (the original `.mark` highlighting from older versions is dropped — most ATS and recruiters don't render it cleanly).
- **Section headings:** Centered, bold, smallcaps (e.g., `Technical Skills`, `Professional Experience`, `Education / Certifications`).
- **Skills table:** 2-column, no visible borders. Left column has bold category labels (`Languages:`, `Frameworks:`, etc.); right column has the comma-separated values.
- **Experience entries:**
  - One row with company (bold) + location on the left and dates right-aligned (tab stop).
  - Role title in bold on the next line.
  - Italic / regular description paragraph (1–3 sentences).
  - Bullet list of achievements. Lead phrases in bold where helpful.

## Generator config schema

`scripts/generate-resume.js` accepts a JSON config via `--config <path>`:

```json
{
  "contact": {
    "name": "Jordan Example",
    "locationLine": "Springfield, ST",
    "phone": "555.010.0100",
    "email": "jordan@example.com",
    "rightSecondary": { "label": "linkedin.com/in/jordanexample", "url": "https://linkedin.com/in/jordanexample" }
  },
  "headline": {
    "title": "SENIOR FULL-STACK ENGINEER",
    "subtitle": "REACT · NODE.JS · SUPABASE · AGENTIC AI"
  },
  "summary": "Full-Stack Software Engineer with 5+ years ...",
  "skills": [
    { "label": "Languages", "value": "TypeScript, JavaScript, SQL, ..." },
    { "label": "Frameworks", "value": "React, Next.js, Node.js, Express, ..." }
  ],
  "experience": [
    {
      "company": "Acme Inc.",
      "location": "Remote — Springfield, ST",
      "dates": "2021 – Present",
      "title": "Senior Frontend Engineer",
      "description": "Owns the design system and web performance budgets ...",
      "bullets": [
        "**Led** the accessibility remediation to WCAG AA across 40 screens.",
        "Cut page-load time 45% via route-level code splitting."
      ]
    }
  ],
  "education": [
    { "primary": "B.S. Computer Science, State University (2018)", "secondary": "..." }
  ],
  "certifications": [
    "AWS Certified Cloud Practitioner",
    "Certified ScrumMaster (CSM)"
  ]
}
```

### Notes for callers

- `bullets` accepts inline markdown for **bold** lead-ins. The script renders `**foo**` as `bold`.
- `rightSecondary.url` is optional; if omitted, the label renders as plain text.
- `experience[].description` is optional. Omit it for entries where the role doesn't need a one-paragraph intro.
- `certifications` is optional and renders as a compact bullet list under Education.
- Page-break behavior: the script doesn't force a page break — let Word reflow. Aim for ≤2 pages.

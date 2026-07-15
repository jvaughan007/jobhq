# Claude dependencies — what must be installed for JobHQ to run

JobHQ's Scout and Worker run inside **Claude Code**. Everything below is either
checked by the in-app onboarding wizard (`http://localhost:3200/onboarding`) or
optional. The same checks live in **Settings → Setup health**.

## 1. Claude Code + subscription (required)
- **What:** the `claude` CLI, logged in with a **Pro or Max** subscription.
- **Why:** runs the Scout and Worker at no per-use cost. This is the
  "orchestrator brain"; per-agent model choices from onboarding are passed via
  `--model`.
- **Install:** `npm install -g @anthropic-ai/claude-code`, then run `claude`
  and follow the login.
- **Verify:** `claude --version` prints a version; running `claude` opens a
  session without asking for an API key.

## 2. Career profile (required — created by onboarding)
- **What:** `profile/career-profile.md` — your master career history and the
  single source of truth for scoring and résumés. **Keep it current.**
- **How it's made:** the onboarding wizard builds it from your answers plus
  your pasted résumé and LinkedIn text. A blank template ships at
  `profile/career-profile.template.md`.
- **Fallback:** if you already keep a `career-profile.md` inside your own
  resume-writer skill (`~/.claude/skills/resume-writer/assets/`), the playbooks
  use it when the repo-local file is absent.

## 3. `resume-writer` skill (recommended) + bundled fallback generators
- **Primary path:** the `resume-writer` Claude Code skill at
  `~/.claude/skills/resume-writer/` (override with `RESUME_WRITER_DIR`). When
  present, `render-resume.sh` uses its generator — the highest-quality
  template and the same behavior as the original working setup. Install or
  restore it when moving machines.
- **Cold-start fallback:** if the skill isn't installed, the bundled
  `scripts/gen-resume.mjs` / `scripts/gen-cover.mjs` still produce clean,
  ATS-friendly documents (the `docx` package is a repo dependency), so a fresh
  clone is never blocked.
- **PDF export:** **LibreOffice** (`soffice`) — optional; without it you still
  get `.docx` files.
- **Verify:** `ls ~/.claude/skills/resume-writer/scripts/generate-resume.js`.

## 4. Connectors (optional — future phases)
- **What:** Gmail / Google Calendar / Microsoft 365 connected to Claude
  (claude.ai → Settings → Connectors, or `/mcp` in Claude Code).
- **Why:** upcoming phases draft follow-up emails and add interview events.
  Nothing in the current release requires them.
- **Scopes to grant:** mail **read-only**; calendar **read + write**. JobHQ
  never auto-sends email and never auto-submits applications.

## 5. In-repo playbooks (committed here — no install needed)
- `scout/scout-playbook.md` — the Scout's instructions.
- `scripts/process-queue.md` — the Worker's instructions.
- `CLAUDE.md` — house rules for operating this repo with Claude Code.

## Quick "is everything ready?" checklist
The onboarding wizard and Settings → Setup health run these for you:
```text
[ ] node -v                          → v20+
[ ] claude --version                 → prints a version
[ ] profile/career-profile.md        → exists (onboarding writes it)
[ ] scout/searches.json              → exists (onboarding writes it)
[ ] which soffice                    → optional, for PDFs
[ ] npm test                         → all suites pass
[ ] npm run build                    → compiles
```

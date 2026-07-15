#!/bin/bash
# Render a POLISHED résumé .docx (+ .pdf).
#
#   bash scripts/render-resume.sh <config.json> <out.docx>
#
# Generator precedence:
#   1. The resume-writer Claude Code skill, when installed — this is the
#      primary, highest-quality path and matches the local working setup.
#      Default location ~/.claude/skills/resume-writer (override with
#      RESUME_WRITER_DIR).
#   2. The bundled scripts/gen-resume.mjs — cold-start fallback so a fresh
#      clone can still generate documents before installing the skill.
set -euo pipefail
CONFIG="$1"; OUT="$2"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SKILL_DIR="${RESUME_WRITER_DIR:-$HOME/.claude/skills/resume-writer}"
if [ -f "$SKILL_DIR/scripts/generate-resume.js" ]; then
  GEN="$SKILL_DIR/scripts/generate-resume.js"
  # The skill's generator needs the `docx` package. Resolution order: the
  # skill's own node_modules (if it has one) wins automatically; otherwise
  # NODE_PATH lets it use JobHQ's bundled copy (with the old global-install
  # location as a last resort for legacy setups).
  export NODE_PATH="${NODE_PATH:-$ROOT/node_modules:/opt/homebrew/lib/node_modules}"
else
  GEN="$ROOT/scripts/gen-resume.mjs"
fi

mkdir -p "$(dirname "$OUT")"
node "$GEN" --config "$CONFIG" --out "$OUT"
# Make a PDF next to the .docx (LibreOffice). Non-fatal if it can't.
SOFFICE="${SOFFICE:-/Applications/LibreOffice.app/Contents/MacOS/soffice}"
command -v soffice >/dev/null 2>&1 && SOFFICE="$(command -v soffice)"
if [ -x "$SOFFICE" ]; then
  "$SOFFICE" --headless --convert-to pdf --outdir "$(dirname "$OUT")" "$OUT" >/dev/null 2>&1 \
    && echo "PDF:  ${OUT%.docx}.pdf" || echo "(PDF step skipped)"
fi
echo "DOCX: $OUT"

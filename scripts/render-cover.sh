#!/bin/bash
# Render a POLISHED, NARRATIVE cover letter .docx (+ .pdf) — house format
# (centered name + contact line incl. GitHub, date, salutation, justified
# paragraphs, sign-off). Uses the generator that ships with JobHQ; `docx` is a
# local dependency, so no global installs are needed.
#
#   bash scripts/render-cover.sh <config.json> <out.docx>
#
# Config schema (JSON): { name, date, salutation, signOff, signature,
#   contact:{phone, email, linkedin:{label,url}, github:{label,url}},
#   paragraphs:[".."] }
set -euo pipefail
CONFIG="$1"; OUT="$2"
GEN="$(dirname "$0")/gen-cover.mjs"
mkdir -p "$(dirname "$OUT")"
node "$GEN" --config "$CONFIG" --out "$OUT"
SOFFICE="${SOFFICE:-/Applications/LibreOffice.app/Contents/MacOS/soffice}"
command -v soffice >/dev/null 2>&1 && SOFFICE="$(command -v soffice)"
if [ -x "$SOFFICE" ]; then
  "$SOFFICE" --headless --convert-to pdf --outdir "$(dirname "$OUT")" "$OUT" >/dev/null 2>&1 \
    && echo "PDF:  ${OUT%.docx}.pdf" || echo "(PDF step skipped)"
fi
echo "DOCX: $OUT"

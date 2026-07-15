#!/bin/bash
# Run the JobHQ Scout headlessly: fetch fresh postings, score them, and write
# job cards into jobs.db. Logs to scout/logs/ (untracked).
#
# IMPORTANT: test interactively first (README "Running the Scout"). Headless runs
# use --permission-mode acceptEdits, and the Scout reads external job-posting
# text — keep its writable surface confined to this repo and review logs
# occasionally. Only use this once interactive runs are boringly reliable.

set -euo pipefail
cd "$(dirname "$0")/.."   # repo root — the playbook's commands assume it
mkdir -p scout/logs
STAMP="$(date +%Y%m%d-%H%M%S)"
LOG="scout/logs/scout-$STAMP.log"

echo "[$STAMP] starting JobHQ scout" | tee -a "$LOG"

# Use the Claude subscription (OAuth), not a stray/invalid env API key, or headless
# `claude -p` fails with "Invalid API key · Fix external API key".
unset ANTHROPIC_API_KEY 2>/dev/null || true

# Per-agent model from Settings (charset-guarded — it lands in a command line).
MODEL="$(sqlite3 data/jobs.db "SELECT value FROM settings WHERE key='scout_model';" 2>/dev/null || true)"
MODEL_ARGS=()
if [[ "$MODEL" =~ ^[A-Za-z0-9.-]{1,64}$ ]]; then MODEL_ARGS=(--model "$MODEL"); fi

claude -p "$(cat scout/scout-playbook.md)" --permission-mode acceptEdits "${MODEL_ARGS[@]}" >> "$LOG" 2>&1

echo "[$(date +%H:%M:%S)] done. pipeline snapshot:" | tee -a "$LOG"
sqlite3 data/jobs.db \
  "SELECT stage, COUNT(*) FROM jobs GROUP BY stage ORDER BY 2 DESC;" | tee -a "$LOG"

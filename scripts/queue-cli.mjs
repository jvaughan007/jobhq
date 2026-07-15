#!/usr/bin/env node
// Deterministic queue CLI for the Worker (Claude Code). No AI here — just DB ops
// against jobhq/data/jobs.db, mirroring src/lib/queue.ts.
//
//   node scripts/queue-cli.mjs list-pending
//   node scripts/queue-cli.mjs complete GQ-001 --paths a.docx,b.docx --kinds resume,cover
//   node scripts/queue-cli.mjs fail GQ-001 --error "reason"

import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JOBHQ = path.resolve(__dirname, "..");
const DB_PATH = process.env.DATABASE_PATH || path.join(JOBHQ, "data", "jobs.db");
const require = createRequire(path.join(JOBHQ, "package.json"));
const Database = require("better-sqlite3");

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");

function flag(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? null : process.argv[i + 1];
}
function nextId(prefix) {
  db.prepare("INSERT OR IGNORE INTO sequences (entity_type, next_val) VALUES (?, 1)").run(prefix);
  const row = db
    .prepare("UPDATE sequences SET next_val = next_val + 1 WHERE entity_type = ? RETURNING next_val - 1 AS val")
    .get(prefix);
  return `${prefix}-${String(row.val).padStart(3, "0")}`;
}

const cmd = process.argv[2];
const now = new Date().toISOString();

if (cmd === "list-pending") {
  const rows = db
    .prepare(
      `SELECT q.id, q.job_id, q.type, j.company, j.role, j.url, j.jd_text
       FROM generation_queue q JOIN jobs j ON j.id = q.job_id
       WHERE q.status = 'pending'`
    )
    .all();
  console.log(JSON.stringify(rows, null, 2));
} else if (cmd === "complete") {
  const id = process.argv[3];
  const paths = (flag("paths") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const kinds = (flag("kinds") || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (paths.length !== kinds.length || paths.length === 0) {
    console.error("complete needs equal --paths and --kinds");
    process.exit(2);
  }
  const row = db.prepare("SELECT * FROM generation_queue WHERE id = ?").get(id);
  if (!row) { console.error(`No queue row ${id}`); process.exit(2); }
  for (let i = 0; i < paths.length; i++) {
    db.prepare(
      "INSERT INTO documents (id, job_id, kind, path, created_at) VALUES (?,?,?,?,?)"
    ).run(nextId("DOC"), row.job_id, kinds[i], paths[i], now);
  }
  db.prepare(
    "UPDATE generation_queue SET status='done', completed_at=?, output_paths=? WHERE id=?"
  ).run(now, JSON.stringify(paths), id);
  console.log(`DONE ${id} (${paths.length} docs)`);
} else if (cmd === "fail") {
  const id = process.argv[3];
  db.prepare("UPDATE generation_queue SET status='error', error=?, completed_at=? WHERE id=?").run(
    flag("error") || "unknown", now, id
  );
  console.log(`FAILED ${id}`);
} else {
  console.error("usage: queue-cli.mjs list-pending | complete <id> --paths .. --kinds .. | fail <id> --error ..");
  process.exit(2);
}

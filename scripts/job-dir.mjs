#!/usr/bin/env node
// Print the per-job application directory (relative to jobhq), filesystem-safe.
// Structure: applications/<Company>/<Job Title>/  — one folder per listing, so
// multiple roles at the same company never collide.
//
//   node scripts/job-dir.mjs "<company>" "<role>"
//   -> applications/Glue/Software Engineer, Frontend
//
// Sanitizes path-breaking characters (/ \ : * ? " < > |) to "-", keeps spaces,
// commas, and parens (macOS-safe), collapses whitespace, strips trailing dots.
function sanitize(s) {
  return String(s)
    .replace(/[\/\\:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    || "Unknown";
}
const company = process.argv[2];
const role = process.argv[3];
if (!company || !role) {
  console.error('usage: job-dir.mjs "<company>" "<role>"');
  process.exit(2);
}
console.log(`applications/${sanitize(company)}/${sanitize(role)}`);

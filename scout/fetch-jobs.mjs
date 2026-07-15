#!/usr/bin/env node
// JobHQ job fetcher — actively pulls postings from COMPLIANT job APIs (no scraping).
// Deterministic, no AI. Outputs a JSON array of NEW postings (deduped against the
// DB) to stdout; the Scout then scores each and writes it via jobhq-add.mjs.
//
//   node fetch-jobs.mjs --days 7      # first run: last 7 days
//   node fetch-jobs.mjs --days 1      # daily run: last 24h
//
// Sources: RemoteOK (no key), Greenhouse/Lever per company (no key),
// Adzuna (if ADZUNA_* set), JSearch (if RAPIDAPI_KEY set). A failing source is
// skipped with a warning; others still run.

import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JOBHQ = path.resolve(__dirname, "..");
const DB_PATH = process.env.DATABASE_PATH || path.join(JOBHQ, "data", "jobs.db");
const require = createRequire(path.join(JOBHQ, "package.json"));
const Database = require("better-sqlite3");

const warn = (m) => process.stderr.write(`[fetch-jobs] ${m}\n`);

// ---- tiny .env loader (no dependency) ----
function loadEnv() {
  const envPath = path.join(JOBHQ, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnv();

// ---- pure helpers (mirror src/lib/fetching.ts) ----
const DAY = 86_400_000;
const truncateJd = (jd, max = 8000) => {
  if (!jd) return null;
  const c = String(jd).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  return c.length > max ? c.slice(0, max) + "…" : c;
};
const withinDays = (postedAt, now, days) => {
  if (!postedAt) return true;
  const t = new Date(postedAt).getTime();
  if (Number.isNaN(t)) return true;
  return t >= new Date(now).getTime() - days * DAY;
};
// Title-based relevance (mirror of src/lib/fetching.ts isRelevantRole): keep a
// posting only if its ROLE TITLE matches an include and no exclude term.
const isRelevantRole = (role, includes, excludes) => {
  const t = (role || "").toLowerCase();
  if (!includes.some((k) => t.includes(k.toLowerCase()))) return false;
  if (excludes.some((k) => t.includes(k.toLowerCase()))) return false;
  return true;
};

// ---- args + config ----
const daysArg = (() => {
  const i = process.argv.indexOf("--days");
  return i === -1 ? null : Number(process.argv[i + 1]);
})();
// Your real search config is the untracked scout/searches.json (copy the
// committed example and edit it); the example keeps a fresh clone working.
const cfgPath = ["searches.json", "searches.example.json"]
  .map((f) => path.join(__dirname, f))
  .find(existsSync);
if (!cfgPath) {
  console.error("No scout/searches.json or scout/searches.example.json found.");
  process.exit(1);
}
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const days = daysArg ?? cfg.defaultDays ?? 7;
const now = new Date().toISOString();
const roleIncludes = cfg.roleIncludes ?? [];
const excludeTitles = cfg.excludeTitles ?? [];

async function getJson(url, opts = {}) {
  const res = await fetch(url, { headers: { "user-agent": "JobHQ/1.0 (personal job search)", ...(opts.headers || {}) } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

// ---- sources ----
async function remoteok() {
  const data = await getJson("https://remoteok.com/api");
  return data
    .filter((j) => j && j.position && j.url)
    .map((j) => ({
      company: j.company || "Unknown",
      role: j.position,
      url: j.url,
      location: j.location || "Remote",
      workMode: "remote",
      compMin: j.salary_min || null,
      compMax: j.salary_max || null,
      source: "RemoteOK",
      jdText: truncateJd(j.description),
      postedAt: j.date || (j.epoch ? new Date(j.epoch * 1000).toISOString() : null),
    }));
}

async function greenhouse(company) {
  const data = await getJson(`https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`);
  return (data.jobs || []).map((j) => ({
    company: company,
    role: j.title,
    url: j.absolute_url,
    location: j.location?.name || null,
    workMode: null,
    source: `Greenhouse/${company}`,
    jdText: truncateJd(j.content),
    postedAt: j.updated_at || null,
  }));
}

async function lever(company) {
  const data = await getJson(`https://api.lever.co/v0/postings/${company}?mode=json`);
  return (data || []).map((j) => ({
    company: company,
    role: j.text,
    url: j.hostedUrl,
    location: j.categories?.location || null,
    workMode: j.workplaceType || null,
    source: `Lever/${company}`,
    jdText: truncateJd(j.descriptionPlain || j.description),
    postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
  }));
}

async function adzuna() {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  if (!id || !key) return [];
  const country = cfg.adzunaCountry || "us";
  const out = [];
  for (const q of cfg.queries || []) {
    const u = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${id}&app_key=${key}` +
      `&what=${encodeURIComponent(q)}&max_days_old=${days}&results_per_page=25&content-type=application/json`;
    const data = await getJson(u);
    for (const j of data.results || []) {
      out.push({
        company: j.company?.display_name || "Unknown",
        role: j.title,
        url: j.redirect_url,
        location: j.location?.display_name || null,
        workMode: null,
        compMin: j.salary_min ? Math.round(j.salary_min) : null,
        compMax: j.salary_max ? Math.round(j.salary_max) : null,
        source: "Adzuna",
        jdText: truncateJd(j.description),
        postedAt: j.created || null,
      });
    }
  }
  return out;
}

async function jsearch() {
  const key = process.env.RAPIDAPI_KEY;
  if (!key) return [];
  const datePosted = days <= 1 ? "today" : days <= 3 ? "3days" : days <= 7 ? "week" : "month";
  const out = [];
  for (const q of cfg.queries || []) {
    const u = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(q + " remote")}&date_posted=${datePosted}&num_pages=1`;
    const data = await getJson(u, { headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": "jsearch.p.rapidapi.com" } });
    for (const j of data.data || []) {
      out.push({
        company: j.employer_name || "Unknown",
        role: j.job_title,
        url: j.job_apply_link,
        location: [j.job_city, j.job_country].filter(Boolean).join(", ") || null,
        workMode: j.job_is_remote ? "remote" : null,
        compMin: j.job_min_salary || null,
        compMax: j.job_max_salary || null,
        source: "JSearch",
        jdText: truncateJd(j.job_description),
        postedAt: j.job_posted_at_datetime_utc || null,
      });
    }
  }
  return out;
}

// ---- run all sources ----
async function safe(label, fn) {
  try {
    const r = await fn();
    warn(`${label}: ${r.length} raw`);
    return r;
  } catch (e) {
    warn(`${label}: SKIPPED (${e.message})`);
    return [];
  }
}

const all = [];
all.push(...(await safe("RemoteOK", remoteok)));
for (const c of cfg.greenhouse || []) all.push(...(await safe(`Greenhouse/${c}`, () => greenhouse(c))));
for (const c of cfg.lever || []) all.push(...(await safe(`Lever/${c}`, () => lever(c))));
all.push(...(await safe("Adzuna", adzuna)));
all.push(...(await safe("JSearch", jsearch)));

// ---- filter (date + keyword), dedupe vs DB + within-batch ----
const db = new Database(DB_PATH, { readonly: true });
const knownUrls = new Set(db.prepare("SELECT url FROM jobs WHERE url IS NOT NULL").all().map((r) => r.url));
db.close();

const filtered = all.filter(
  (p) => p.url && withinDays(p.postedAt, now, days) && isRelevantRole(p.role, roleIncludes, excludeTitles)
);
const seen = new Set();
const fresh = [];
for (const p of filtered) {
  if (knownUrls.has(p.url) || seen.has(p.url)) continue;
  seen.add(p.url);
  fresh.push(p);
}

warn(`TOTAL: ${all.length} raw -> ${filtered.length} relevant -> ${fresh.length} new (after dedup vs DB)`);
process.stdout.write(JSON.stringify(fresh, null, 2) + "\n");

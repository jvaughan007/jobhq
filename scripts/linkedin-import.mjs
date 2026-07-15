#!/usr/bin/env node
// LinkedIn profile snapshot — captures YOUR OWN profile with YOUR OWN browser.
//
//   node scripts/linkedin-import.mjs "https://www.linkedin.com/in/yourhandle"
//
// What it does (deterministic, no AI):
//   1. Opens a VISIBLE Chrome/Edge window (via playwright-core) with a
//      persistent local profile at data/browser-profile/ — so you log in to
//      LinkedIn once, as yourself, and stay logged in for future refreshes.
//   2. Navigates to the profile URL you provided. If LinkedIn asks you to log
//      in, the script simply waits while you do it in the visible window.
//   3. Captures a full-page screenshot + the visible profile text (name,
//      headline, about, experience, skills as rendered) into
//      profile/linkedin/ and records when it ran.
//
// Boundaries, on purpose:
//   - One page, one capture, user-triggered. The app enforces a 30-day gap
//     between refreshes. This is your own data, fetched the way you'd read it
//     yourself — not bulk collection.
//   - Everything stays local (profile/linkedin/ and data/browser-profile/ are
//     gitignored).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "profile", "linkedin");
const BROWSER_DIR = path.join(ROOT, "data", "browser-profile");
const STATUS = path.join(OUT_DIR, "status.json");
const META = path.join(OUT_DIR, "latest.json");

const url = process.argv[2];
const URL_RE = /^https:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_.%]+\/?$/;
if (!url || !URL_RE.test(url)) {
  console.error('Usage: linkedin-import.mjs "https://www.linkedin.com/in/<your-handle>"');
  process.exit(2);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(BROWSER_DIR, { recursive: true });

function writeStatus(state, message) {
  fs.writeFileSync(STATUS, JSON.stringify({ state, message, at: new Date().toISOString() }, null, 2));
}

const { chromium } = await import("playwright-core");

async function launch() {
  // Use the browser already on the machine — no downloads required.
  // Make the window look like ordinary Chrome, not an automated one: drop the
  // "enable-automation" switch (which sets navigator.webdriver and shows the
  // "controlled by automated software" infobar) and turn off the
  // AutomationControlled blink feature. This lets normal LinkedIn login work.
  // (Google's own SSO screen may still refuse automation — the app tells users
  // to sign in with their LinkedIn email + password, which has no such gate.)
  const opts = {
    headless: false,
    viewport: { width: 1280, height: 900 },
    ignoreDefaultArgs: ["--enable-automation"],
    args: ["--disable-blink-features=AutomationControlled", "--no-default-browser-check"],
  };
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launchPersistentContext(BROWSER_DIR, { ...opts, channel });
    } catch {
      /* try next channel */
    }
  }
  // Last resort: a Playwright-managed Chromium, if the user installed one.
  try {
    return await chromium.launchPersistentContext(BROWSER_DIR, opts);
  } catch {
    return null;
  }
}

writeStatus("running", "Opening your browser…");
const context = await launch();
if (!context) {
  writeStatus("error", "No Chrome or Edge found. Install Google Chrome, or run: npx playwright install chromium");
  process.exit(1);
}

try {
  // Belt-and-suspenders: also hide navigator.webdriver at the page level.
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  });
  const page = context.pages()[0] ?? (await context.newPage());
  writeStatus(
    "running",
    "Log in with your LinkedIn email and password in the window (not 'Continue with Google')."
  );
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });

  // Wait (up to 5 minutes) for the actual profile to render. If LinkedIn shows
  // a login/authwall, the user logs in manually in the visible window and the
  // page lands on the profile afterwards.
  const deadline = Date.now() + 5 * 60_000;
  let ready = false;
  while (Date.now() < deadline) {
    const authwall = /authwall|checkpoint|login|signup/.test(page.url());
    const hasProfile = await page
      .locator("main h1")
      .first()
      .isVisible()
      .catch(() => false);
    if (hasProfile && !authwall) {
      ready = true;
      break;
    }
    if (authwall)
      writeStatus(
        "running",
        "Waiting for you to log in — use your LinkedIn email + password, not 'Continue with Google'."
      );
    await page.waitForTimeout(2000);
    if (!/linkedin\.com/.test(page.url())) await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
  }
  if (!ready) throw new Error("Timed out waiting for the profile to load (did the login complete?)");

  writeStatus("running", "Capturing your profile…");
  // Let lazy sections render, the way a person scrolling would.
  for (let y = 0; y < 6; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(700);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);

  const text = await page.evaluate(() => {
    const main = document.querySelector("main");
    return (main ?? document.body).innerText;
  });
  const stamp = new Date().toISOString();
  fs.writeFileSync(path.join(OUT_DIR, "profile.txt"), `Captured ${stamp} from ${url}\n\n${text}\n`);
  await page.screenshot({ path: path.join(OUT_DIR, "snapshot.png"), fullPage: true }).catch(() => {});
  fs.writeFileSync(META, JSON.stringify({ url, capturedAt: stamp, chars: text.length }, null, 2));
  writeStatus("done", `Captured ${text.length.toLocaleString()} characters.`);
  console.log(`Captured ${text.length} chars -> profile/linkedin/`);
} catch (e) {
  writeStatus("error", e?.message ?? String(e));
  process.exitCode = 1;
} finally {
  await context.close().catch(() => {});
}

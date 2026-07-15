import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import path from "node:path";
import { readJson, badRequest } from "@/lib/api";
import { MAX_RESUME_BYTES, resumeExtension } from "@/lib/resume-upload";
import {
  LINKEDIN_URL_RE,
  linkedinRefreshAllowed,
  readLinkedinMeta,
  readLinkedinStatus,
  saveLinkedinPdf,
} from "@/lib/setup";

export const dynamic = "force-dynamic";

// Current snapshot/import state for the onboarding step and Settings.
export function GET() {
  const meta = readLinkedinMeta();
  const status = readLinkedinStatus();
  const throttle = linkedinRefreshAllowed(meta?.capturedAt ?? null, new Date());
  return NextResponse.json({
    capturedAt: meta?.capturedAt ?? null,
    url: meta?.url ?? null,
    running: status?.state === "running",
    lastMessage: status?.message ?? null,
    lastState: status?.state ?? null,
    refreshAllowed: throttle.allowed,
    nextAllowedAt: throttle.nextAllowedAt,
  });
}

// Launches the local, visible-browser capture of the user's own profile.
// Deterministic (browser automation, no AI). The 30-day throttle is enforced
// HERE, server-side — the UI disabling is just a courtesy.
export async function POST(req: NextRequest) {
  // Fallback path (no automation, no Google login gate): upload LinkedIn's own
  // "Save to PDF" export. Reliable regardless of how the account signs in.
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return badRequest("attach a PDF file field");
    if (resumeExtension(file.name) !== ".pdf") return badRequest("upload the LinkedIn PDF export (.pdf)");
    if (file.size > MAX_RESUME_BYTES) return badRequest("file too large (10 MB max)");
    const buffer = Buffer.from(await file.arrayBuffer());
    const snap = await saveLinkedinPdf(buffer);
    return NextResponse.json({ ok: true, source: "pdf", capturedAt: snap.capturedAt, chars: snap.text.length });
  }

  const body = await readJson(req);
  if (typeof body.url !== "string" || !LINKEDIN_URL_RE.test(body.url.trim())) {
    return badRequest("url must look like https://www.linkedin.com/in/your-handle");
  }
  const url = body.url.trim();

  const status = readLinkedinStatus();
  if (status?.state === "running") {
    return NextResponse.json({ error: "an import is already running" }, { status: 409 });
  }
  const meta = readLinkedinMeta();
  const throttle = linkedinRefreshAllowed(meta?.capturedAt ?? null, new Date());
  if (!throttle.allowed) {
    return NextResponse.json(
      {
        error: `LinkedIn snapshots refresh at most once a month. Next refresh available ${throttle.nextAllowedAt?.slice(0, 10)}.`,
        nextAllowedAt: throttle.nextAllowedAt,
      },
      { status: 429 }
    );
  }

  const script = path.join(process.cwd(), "scripts", "linkedin-import.mjs");
  const child = spawn(process.execPath, [script, url], {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  return NextResponse.json({ ok: true, started: true });
}

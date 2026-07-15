import { NextRequest, NextResponse } from "next/server";
import { badRequest } from "@/lib/api";
import {
  MAX_RESUME_BYTES,
  googleDocExportUrl,
  readResumeMeta,
  resumeExtension,
  saveResume,
} from "@/lib/resume-upload";

export const dynamic = "force-dynamic";

// Current stored-résumé state for onboarding and Settings.
export function GET() {
  const meta = readResumeMeta();
  return NextResponse.json(
    meta
      ? { uploaded: true, originalName: meta.originalName, uploadedAt: meta.uploadedAt, hasText: meta.hasText, source: meta.source }
      : { uploaded: false }
  );
}

// Accepts either multipart/form-data with a `file` field (pdf/doc/docx), or
// JSON {googleDocUrl} for a link-shared Google Doc (fetched as a .docx export).
// The file is stored locally in profile/resume/ for later review.
export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return badRequest("attach a file field");
    if (!resumeExtension(file.name)) return badRequest("supported formats: PDF, DOC, DOCX");
    if (file.size > MAX_RESUME_BYTES) return badRequest("file too large (10 MB max)");
    const buffer = Buffer.from(await file.arrayBuffer());
    const meta = await saveResume(buffer, file.name, "upload");
    return NextResponse.json({ ok: true, ...meta });
  }

  const body = (await req.json().catch(() => null)) as { googleDocUrl?: unknown } | null;
  if (typeof body?.googleDocUrl === "string") {
    const exportUrl = googleDocExportUrl(body.googleDocUrl);
    if (!exportUrl) return badRequest("that doesn't look like a Google Doc link (docs.google.com/document/d/…)");
    let res: Response;
    try {
      res = await fetch(exportUrl, { redirect: "follow" });
    } catch {
      return badRequest("couldn't reach Google Docs — check your connection");
    }
    if (!res.ok || (res.headers.get("content-type") ?? "").includes("text/html")) {
      return badRequest(
        'Google Docs refused the export — the doc must be link-shared ("Anyone with the link"). Or download it as PDF/DOCX and upload the file.'
      );
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > MAX_RESUME_BYTES) return badRequest("document too large (10 MB max)");
    const meta = await saveResume(buffer, "google-doc.docx", "google-doc");
    return NextResponse.json({ ok: true, ...meta });
  }

  return badRequest("send multipart/form-data with a file, or JSON with googleDocUrl");
}

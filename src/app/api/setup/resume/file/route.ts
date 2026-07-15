import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { contentTypeFor, dispositionFilename } from "@/lib/files";
import { readResumeMeta, storedResumePath } from "@/lib/resume-upload";

export const dynamic = "force-dynamic";

// Serves the ONE stored résumé for review. No user-supplied path is involved —
// the location comes from meta.json inside profile/resume/, so there is no
// traversal surface.
export async function GET() {
  const meta = readResumeMeta();
  const abs = storedResumePath();
  if (!meta || !abs) return NextResponse.json({ error: "no resume uploaded" }, { status: 404 });
  const data = await readFile(abs);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "content-type": contentTypeFor(abs),
      "content-disposition": `inline; filename="${dispositionFilename(meta.originalName || abs)}"`,
    },
  });
}

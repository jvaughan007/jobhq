import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { resolveServablePath, contentTypeFor, dispositionFilename } from "@/lib/files";

export async function GET(req: NextRequest) {
  const rel = req.nextUrl.searchParams.get("path");
  if (!rel) return NextResponse.json({ error: "path required" }, { status: 400 });

  const abs = await resolveServablePath(rel);
  if (!abs) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const data = await readFile(abs);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "content-type": contentTypeFor(abs),
        "content-disposition": `inline; filename="${dispositionFilename(abs)}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}

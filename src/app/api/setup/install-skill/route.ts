import { NextResponse } from "next/server";
import { installResumeWriterSkill, resumeWriterSkillExists } from "@/lib/setup";

export const dynamic = "force-dynamic";

// One-click install of the bundled resume-writer skill into
// ~/.claude/skills/. Deterministic file copy; never overwrites an existing
// (possibly customized) installation.
export async function POST() {
  try {
    const result = installResumeWriterSkill();
    return NextResponse.json({ ok: true, ...result, present: resumeWriterSkillExists() });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "install failed" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDocuments } from "@/lib/queue";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return NextResponse.json(getDocuments(db, id));
}

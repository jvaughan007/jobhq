import { and, eq, inArray } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { generationQueue, documents } from "@/lib/db/schema";
import { nextId } from "@/lib/ids";

export type GenType = "resume" | "cover" | "both";
export type QueueRow = typeof generationQueue.$inferSelect;
export type Document = typeof documents.$inferSelect;

export function enqueueGeneration(
  database: DB,
  jobId: string,
  type: GenType,
  now: string
): { id: string; status: string; created: boolean } {
  // Idempotent: reuse an existing open request for the same (job, type).
  const open = database
    .select()
    .from(generationQueue)
    .where(
      and(
        eq(generationQueue.jobId, jobId),
        eq(generationQueue.type, type),
        inArray(generationQueue.status, ["pending", "processing"])
      )
    )
    .get();
  if (open) return { id: open.id, status: open.status, created: false };

  const id = nextId(database, "GQ");
  database
    .insert(generationQueue)
    .values({ id, jobId, type, status: "pending", requestedAt: now, outputPaths: "[]" })
    .run();
  return { id, status: "pending", created: true };
}

export function listPending(database: DB): QueueRow[] {
  return database
    .select()
    .from(generationQueue)
    .where(eq(generationQueue.status, "pending"))
    .all();
}

export function markProcessing(database: DB, id: string): void {
  database.update(generationQueue).set({ status: "processing" }).where(eq(generationQueue.id, id)).run();
}

export function completeGeneration(
  database: DB,
  id: string,
  docs: { kind: "resume" | "cover" | "answers"; path: string }[],
  now: string
): void {
  // Documents and the queue status must land together — a crash mid-way would
  // otherwise leave documents recorded against a still-"processing" request.
  database.transaction(() => {
    const row = database.select().from(generationQueue).where(eq(generationQueue.id, id)).get();
    if (!row) throw new Error(`No queue row ${id}`);
    for (const d of docs) {
      database
        .insert(documents)
        .values({ id: nextId(database, "DOC"), jobId: row.jobId, kind: d.kind, path: d.path, createdAt: now })
        .run();
    }
    database
      .update(generationQueue)
      .set({ status: "done", completedAt: now, outputPaths: JSON.stringify(docs.map((d) => d.path)) })
      .where(eq(generationQueue.id, id))
      .run();
  });
}

export function failGeneration(database: DB, id: string, message: string, now: string): void {
  database
    .update(generationQueue)
    .set({ status: "error", error: message, completedAt: now })
    .where(eq(generationQueue.id, id))
    .run();
}

export function getDocuments(database: DB, jobId: string): Document[] {
  return database.select().from(documents).where(eq(documents.jobId, jobId)).all();
}

import { sql } from "drizzle-orm";
import { sequences } from "@/lib/db/schema";
import type { DB } from "@/lib/db";

export type IdPrefix = "JOB" | "CON" | "GQ" | "DOC" | "SES" | "STP" | "PRF";

export function nextId(database: DB, prefix: IdPrefix): string {
  // Seed the sequence row if absent, then atomically consume the next value.
  database
    .insert(sequences)
    .values({ entityType: prefix, nextVal: 1 })
    .onConflictDoNothing()
    .run();
  const row = database.get<{ val: number }>(
    sql`UPDATE sequences SET next_val = next_val + 1 WHERE entity_type = ${prefix} RETURNING next_val - 1 AS val`
  );
  if (!row) throw new Error(`No sequence for prefix ${prefix}`);
  return `${prefix}-${String(row.val).padStart(3, "0")}`;
}

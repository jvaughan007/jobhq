import type { DB } from "@/lib/db";
import { jobs } from "@/lib/db/schema";

export type WeekStats = { apps: number; replies: number; interviews: number };

const DAY = 86_400_000;

export function weekStats(database: DB, now: string): WeekStats {
  const cutoff = new Date(new Date(now).getTime() - 7 * DAY).getTime();
  const within = (iso: string | null) => !!iso && new Date(iso).getTime() >= cutoff;

  const all = database.select().from(jobs).all();
  return {
    // apps/replies are windowed *events* — they happened even if the job was
    // archived afterwards, so archived rows still count.
    apps: all.filter((j) => within(j.appliedAt)).length,
    replies: all.filter((j) => within(j.firstReplyAt)).length,
    // interviews is a *current pipeline* stat — archived rows are not active.
    interviews: all.filter((j) => j.stage === "interview" && !j.archived).length,
  };
}

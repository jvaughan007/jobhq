// Pure streak computation. Sundays are neutral (never required, never break);
// today-not-yet-met does not break. A day "counts" if completedCount >= goal.

export type SessionLite = { date: string; goal: number; completedCount: number };

function dayOfWeekUTC(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay(); // 0 = Sunday
}

function prevDay(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function computeStreak(sessions: SessionLite[], todayStr: string): number {
  const byDate = new Map(sessions.map((s) => [s.date, s]));
  let streak = 0;
  let date = todayStr;
  let isToday = true;

  // Bound the walk to avoid any pathological loop.
  for (let i = 0; i < 4000; i++) {
    if (dayOfWeekUTC(date) === 0) {
      // Sunday: neutral. Skip without counting or breaking.
      date = prevDay(date);
      isToday = false;
      continue;
    }
    const s = byDate.get(date);
    const met = s ? s.completedCount >= s.goal : false;
    if (met) {
      streak++;
    } else if (!isToday) {
      break; // a past non-Sunday day that wasn't met ends the streak
    }
    date = prevDay(date);
    isToday = false;
  }
  return streak;
}

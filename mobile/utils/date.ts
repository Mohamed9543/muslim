/** Local calendar date key (YYYY-MM-DD). Never use toISOString() for this: it is UTC. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Whole days between two local dates (b - a). */
export function daysBetween(a: Date, b: Date): number {
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const end = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((end - start) / 86_400_000);
}

/** Day-of-year (1..366) — used for deterministic "item of the day" picks. */
export function dayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86_400_000);
}

/** Stable daily index into a list of `length` items (same for everyone on a given local day). */
export function dailyIndex(length: number, date: Date = new Date(), salt = 0): number {
  if (length <= 0) return 0;
  const seed = date.getFullYear() * 1000 + dayOfYear(date) + salt * 7919;
  return ((seed % length) + length) % length;
}

/** Consecutive-day streak ending today (or yesterday, so a streak isn't lost before today's reading). */
export function computeStreak(activeDays: Iterable<string>, today: Date = new Date()): number {
  const set = new Set(activeDays);
  let cursor = set.has(localDateKey(today)) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(localDateKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

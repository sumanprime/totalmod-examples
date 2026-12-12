// View helpers shared by the pages. Labels always come from the tenant settings (the API).
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function formatDate(iso: string | null): string {
  return iso ? dateFormat.format(new Date(iso)) : "–";
}

const DAY = 24 * 60 * 60 * 1000;

/** Whole days from today to the date: negative when it is in the past. */
export function daysFromToday(iso: string, now = new Date()): number {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const date = new Date(iso);
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.round((day - today) / DAY);
}

export function dueText(iso: string, now = new Date()): string {
  const days = daysFromToday(iso, now);
  if (days === 0) return "due today";
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} overdue`;
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

/** Builds a link to the current page with some query params changed. Empty values are dropped. */
export function withParams(
  path: string,
  current: Record<string, string | undefined>,
  changes: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...current, ...changes })) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

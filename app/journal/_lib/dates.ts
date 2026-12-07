// Entry dates are calendar days ("YYYY-MM-DD") in the writer's local time.
// They are never converted through UTC, and formatting uses a fixed locale so
// server and client render identical strings.

const LOCALE = "en-GB";

function parts(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, opts);
const long = fmt({ day: "numeric", month: "long", year: "numeric" });
const weekday = fmt({ weekday: "long" });
const weekdayShort = fmt({ weekday: "short" });
const month = fmt({ month: "long", year: "numeric" });

export const formatLongDate = (iso: string) => long.format(parts(iso));
export const formatWeekday = (iso: string) => weekday.format(parts(iso));
export const formatWeekdayShort = (iso: string) => weekdayShort.format(parts(iso));
export const formatMonth = (iso: string) => month.format(parts(iso));
export const dayOfMonth = (iso: string) => Number(iso.slice(8, 10));
export const monthKey = (iso: string) => iso.slice(0, 7);

/** Today in the browser's timezone. Client-only. */
export function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

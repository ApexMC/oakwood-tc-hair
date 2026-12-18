/**
 * Week helpers. A "week" is identified by its Monday as a plain YYYY-MM-DD
 * string. All math is done on UTC dates so the server's own time zone never
 * matters; only "today" is looked up in the facility's time zone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function parse(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return toIso(new Date(parse(iso).getTime() + days * DAY_MS));
}

export function addWeeks(monday: string, weeks: number): string {
  return addDays(monday, weeks * 7);
}

/** The calendar date (YYYY-MM-DD) of a moment, as seen in the given time zone. */
export function dateIn(moment: string | Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(moment));
}

/** Today's date (YYYY-MM-DD) in the given time zone. */
export function todayIn(timeZone: string): string {
  return dateIn(new Date(), timeZone);
}

/** The Monday on or before the given date. */
export function mondayOf(iso: string): string {
  const day = parse(iso).getUTCDay(); // 0 = Sunday
  const back = day === 0 ? 6 : day - 1;
  return addDays(iso, -back);
}

export function isMonday(iso: string): boolean {
  return ISO_DATE.test(iso) && !Number.isNaN(parse(iso).getTime()) && parse(iso).getUTCDay() === 1;
}

/**
 * The first week a resident can still ask for: this week on Monday–Friday,
 * next week on Saturday or Sunday.
 */
export function firstBookableMonday(today: string): string {
  const day = parse(today).getUTCDay();
  const weekend = day === 0 || day === 6;
  return weekend ? addDays(mondayOf(today), 7) : mondayOf(today);
}

const short = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});

/** "Mon, Dec 21 – Fri, Dec 25" */
export function weekRangeLabel(monday: string): string {
  return `${short.format(parse(monday))} – ${short.format(parse(addDays(monday, 4)))}`;
}

export type WeekOption = {
  value: string;
  /** "This week", "Next week", or "In 3 weeks" */
  name: string;
  range: string;
};

export function upcomingWeeks(today: string, count: number): WeekOption[] {
  const currentMonday = mondayOf(today);
  const first = firstBookableMonday(today);
  return Array.from({ length: count }, (_, i) => {
    const value = addDays(first, i * 7);
    const weeksAway = Math.round((parse(value).getTime() - parse(currentMonday).getTime()) / (7 * DAY_MS));
    const name = weeksAway === 0 ? "This week" : weeksAway === 1 ? "Next week" : `In ${weeksAway} weeks`;
    return { value, name, range: weekRangeLabel(value) };
  });
}

/** True when the Friday of that week is already behind us. */
export function weekHasPassed(monday: string, today: string): boolean {
  return addDays(monday, 4) < today;
}

/** Friendly heading for a requested week relative to today. */
export function weekHeading(monday: string, today: string): string {
  const currentMonday = mondayOf(today);
  if (monday === currentMonday) return `This week · ${weekRangeLabel(monday)}`;
  if (monday === addDays(currentMonday, 7)) return `Next week · ${weekRangeLabel(monday)}`;
  return `Week of ${weekRangeLabel(monday)}`;
}

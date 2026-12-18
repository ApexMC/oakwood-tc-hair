import { hallLabel } from "./format";
import type { HairRequest } from "./store/types";
import { addDays, addWeeks, dateIn, mondayOf } from "./weeks";

/**
 * Search for the request list.
 *
 * - If the search looks like a date ("12/21", "Dec 21", "December 21, 2026",
 *   "2026-12-21"), it finds requests for the week that date falls in, plus
 *   requests made or finished on that day.
 * - Otherwise every word must appear somewhere in the resident's name, the
 *   services, the hall, the month ("december"), or "this week" / "next week" /
 *   "any week". So "mary color" finds Mary's color appointments.
 */

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // é -> e
    .toLowerCase()
    .replace(/[,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function monthFromWord(word: string): number | null {
  if (word.length < 3) return null;
  const index = MONTHS.findIndex((m) => m.startsWith(word));
  return index === -1 ? null : index + 1;
}

function iso(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
}

/** With no year typed, use whichever year puts the date closest to today. */
function nearestYear(month: number, day: number, today: string): string | null {
  const thisYear = Number(today.slice(0, 4));
  const now = Date.parse(today);
  const candidates = [thisYear - 1, thisYear, thisYear + 1]
    .map((y) => iso(y, month, day))
    .filter((d): d is string => d !== null);
  if (candidates.length === 0) return null;
  return candidates.reduce((best, d) => (Math.abs(Date.parse(d) - now) < Math.abs(Date.parse(best) - now) ? d : best));
}

function withYear(month: number, day: number, yearText: string | undefined, today: string): string | null {
  if (!yearText) return nearestYear(month, day, today);
  const year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);
  return iso(year, month, day);
}

/** "12/21", "Dec 21", "Monday, December 21st 2026", "21 Dec" or "2026-12-21" -> "2026-12-21". Null if it isn't a date. */
export function parseDateQuery(query: string, today: string): string | null {
  const q = normalize(query)
    .replace(/^(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?\s+/, "") // drop a leading weekday
    .replace(/(\d)(st|nd|rd|th)\b/g, "$1"); // 21st -> 21

  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(q);
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]));

  m = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$/.exec(q);
  if (m) return withYear(Number(m[1]), Number(m[2]), m[3], today);

  m = /^([a-z]+)\.?\s+(\d{1,2})(?:\s+(\d{4}))?$/.exec(q);
  if (m) {
    const month = monthFromWord(m[1]);
    return month ? withYear(month, Number(m[2]), m[3], today) : null;
  }

  m = /^(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?$/.exec(q);
  if (m) {
    const month = monthFromWord(m[2]);
    return month ? withYear(month, Number(m[1]), m[3], today) : null;
  }

  return null;
}

function weekWords(weekStart: string | null, today: string): string {
  if (!weekStart) return "any week";
  const current = mondayOf(today);
  if (weekStart === current) return "this week";
  if (weekStart === addWeeks(current, 1)) return "next week";
  return "";
}

const monthName = (isoDate: string) => MONTHS[Number(isoDate.slice(5, 7)) - 1];

export function matchesSearch(request: HairRequest, query: string, today: string, timeZone: string): boolean {
  const q = normalize(query);
  if (!q) return true;

  const created = dateIn(request.createdAt, timeZone);
  const completed = request.completedAt ? dateIn(request.completedAt, timeZone) : null;

  const date = parseDateQuery(query, today);
  if (date) {
    const inWeek = request.weekStart !== null && date >= request.weekStart && date < addWeeks(request.weekStart, 1);
    return inWeek || created === date || completed === date;
  }

  const haystack = normalize(
    [
      request.residentName,
      ...request.services,
      hallLabel(request.hall),
      weekWords(request.weekStart, today),
      request.weekStart ? monthName(request.weekStart) : "",
      request.weekStart ? monthName(addDays(request.weekStart, 4)) : "", // Friday, for weeks that cross into a new month
      monthName(created),
      completed ? monthName(completed) : "",
    ].join(" "),
  );
  return q.split(" ").every((word) => haystack.includes(word));
}

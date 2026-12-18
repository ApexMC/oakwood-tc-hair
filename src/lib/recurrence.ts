import type { HairRequest, NewHairRequest } from "./store/types";
import { addWeeks, mondayOf } from "./weeks";

/**
 * How repeating requests work: only one copy is ever on the list. When the
 * stylist marks it done, the next one is added N weeks later, counted from
 * whichever is later: the week it was asked for, or the week it was done.
 * - Done late: counts from when it was done, so the next one isn't already overdue.
 * - Done early: counts from the week asked for, so the next one doesn't land in that same week.
 */

export function repeatLabel(weeks: number): string {
  return weeks === 1 ? "Every week" : `Every ${weeks} weeks`;
}

/** The week the next copy would be added for, if this request were finished today. */
export function nextWeekIfDoneOn(request: Pick<HairRequest, "weekStart">, repeatWeeks: number, today: string): string {
  const doneWeek = mondayOf(today);
  const from = request.weekStart && request.weekStart > doneWeek ? request.weekStart : doneWeek;
  return addWeeks(from, repeatWeeks);
}

export function followUpFor(finished: HairRequest, today: string): NewHairRequest | null {
  if (!finished.repeatWeeks) return null;
  return {
    residentName: finished.residentName,
    services: finished.services,
    hall: finished.hall,
    notes: finished.notes,
    repeatWeeks: finished.repeatWeeks,
    weekStart: nextWeekIfDoneOn(finished, finished.repeatWeeks, today),
  };
}

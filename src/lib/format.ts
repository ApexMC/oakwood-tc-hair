import { siteConfig } from "./config";

const dateTime = new Intl.DateTimeFormat("en-US", {
  timeZone: siteConfig.timeZone,
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "Wed, Dec 16 at 2:30 PM" in the facility's time zone. */
export function formatWhen(iso: string): string {
  // en-US gives "Wed, Dec 16, 2:30 PM"; swap the last comma for "at".
  return dateTime.format(new Date(iso)).replace(/,(?=[^,]*$)/, " at");
}

/** "3" -> "Hall 3"; "Hall 2" stays as typed. */
export function hallLabel(hall: string): string {
  return /^hall\b/i.test(hall) ? hall : `Hall ${hall}`;
}

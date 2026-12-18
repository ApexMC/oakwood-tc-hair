/**
 * Everything a non-developer is likely to want to change lives here.
 */
export const siteConfig = {
  /** Shown at the top of every page and in the browser tab. */
  name: "Oakwood Hair Appointments",

  /** Services residents can pick from. More than one can be chosen per request. */
  services: [
    "Haircut",
    "Wash & Set",
    "Shampoo & Blow Dry",
    "Color",
    "Perm",
    "Beard Trim",
    "Other",
  ],

  /**
   * The facility's time zone. Used to work out "this week" and to show
   * request times. Evansville, IN is on Central time.
   */
  timeZone: process.env.TIME_ZONE || "America/Chicago",

  /** How many Monday–Friday weeks to offer on the booking form. */
  weeksToOffer: 6,

  /**
   * "Repeat" choices on the booking form, in weeks. When the stylist marks a
   * repeating request done, the next one is added this many weeks later.
   */
  repeatOptions: [1, 2, 4, 6],

  /** How long the shared site password is remembered on a device (days). */
  siteSessionDays: 90,

  /**
   * How long staff mode stays on before the stylist must log in again (hours).
   * Kept short because the nurses' station tablet may be shared.
   */
  staffSessionHours: 12,
} as const;

export const limits = {
  residentName: 80,
  hall: 40,
  notes: 1000,
} as const;

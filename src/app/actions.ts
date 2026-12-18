"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  grantSiteAccess,
  grantStaff,
  isStaff,
  passwordsMatch,
  rememberSentRequest,
  requireSiteAccess,
  revokeStaff,
  sitePassword,
  staffPassword,
} from "@/lib/auth";
import { limits, siteConfig } from "@/lib/config";
import { followUpFor } from "@/lib/recurrence";
import { safeNext } from "@/lib/safe-next";
import { getStore } from "@/lib/store";
import { isMonday, todayIn } from "@/lib/weeks";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function text(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

/* ---------- Passwords ---------- */

export type LoginState = { error: string } | null;

export async function siteLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const site = sitePassword();
  if (!site) {
    return { error: "This website's password hasn't been set up yet. Please ask the person who manages it." };
  }

  const given = text(formData.get("password"));
  const staff = staffPassword();
  const isSite = passwordsMatch(given, site);
  // The staff password also opens the site and turns on staff mode in one step.
  const isStaffPassword = staff ? passwordsMatch(given, staff) : false;

  if (!isSite && !isStaffPassword) {
    await pause(800); // slows down guessing
    return { error: "That password didn't work. Please check it and try again." };
  }

  await grantSiteAccess();
  if (isStaffPassword) await grantStaff();
  redirect(safeNext(formData.get("next")));
}

export async function staffLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  await requireSiteAccess();
  const staff = staffPassword();
  if (!staff) {
    return { error: "The staff password hasn't been set up yet. Please ask the person who manages this website." };
  }
  if (!passwordsMatch(text(formData.get("password")), staff)) {
    await pause(800);
    return { error: "That staff password didn't work. Please check it and try again." };
  }
  await grantStaff();
  redirect("/");
}

export async function staffLogout(): Promise<void> {
  await revokeStaff();
  redirect("/");
}

/* ---------- Booking ---------- */

export type BookingField = "residentName" | "services" | "hall" | "weekStart" | "repeatWeeks" | "notes";
export type BookingResult = { errors: Partial<Record<BookingField | "form", string>> } | null;

export async function createRequest(formData: FormData): Promise<BookingResult> {
  await requireSiteAccess();

  const residentName = text(formData.get("residentName")).replace(/\s+/g, " ");
  const hall = text(formData.get("hall")).replace(/\s+/g, " ");
  const notes = text(formData.get("notes"));
  const weekValue = text(formData.get("weekStart"));
  const repeatValue = text(formData.get("repeatWeeks"));
  const repeatWeeks = repeatValue ? Number(repeatValue) : null;
  const allowed = new Set<string>(siteConfig.services);
  const services = [...new Set(formData.getAll("services").map(String))].filter((s) => allowed.has(s));

  const errors: NonNullable<BookingResult>["errors"] = {};
  if (!residentName) errors.residentName = "Please type the resident's name.";
  else if (residentName.length > limits.residentName) errors.residentName = "That name is too long.";
  if (services.length === 0) errors.services = "Please pick at least one service.";
  if (!hall) errors.hall = "Please type the hall.";
  else if (hall.length > limits.hall) errors.hall = "That hall is too long.";
  if (weekValue && !isMonday(weekValue)) errors.weekStart = "Please pick a week from the list.";
  if (repeatWeeks !== null && !(siteConfig.repeatOptions as readonly number[]).includes(repeatWeeks)) {
    errors.repeatWeeks = "Please pick how often from the list.";
  }
  if (notes.length > limits.notes) errors.notes = `Notes can be up to ${limits.notes} letters long.`;
  if (Object.keys(errors).length > 0) return { errors };

  let id: string;
  try {
    const created = await getStore().create({
      residentName,
      services,
      hall,
      weekStart: weekValue || null,
      repeatWeeks,
      notes,
    });
    id = created.id;
  } catch (error) {
    console.error("Could not save request", error);
    return { errors: { form: "Sorry, the request could not be saved. Please try again in a minute." } };
  }

  await rememberSentRequest(id);
  revalidatePath("/");
  redirect(`/book/thanks?id=${encodeURIComponent(id)}`);
}

/* ---------- Staff actions ---------- */

export type StaffResult = { ok: true } | { ok: false; error: string };

/** "a.d." or "ad" -> "AD". Null unless it's 1–4 letters. */
function cleanInitials(value: unknown): string | null {
  const initials = typeof value === "string" ? value.replace(/[\s.]/g, "").toUpperCase() : "";
  return /^[A-Z]{1,4}$/.test(initials) ? initials : null;
}

const INITIALS_ERROR = "Please type your initials, using letters only (up to 4).";

async function asStaff(work: () => Promise<void>, inputError: string | null = null): Promise<StaffResult> {
  await requireSiteAccess();
  if (!(await isStaff())) {
    return { ok: false, error: "Your staff login has ended. Please log in as staff again." };
  }
  if (inputError) return { ok: false, error: inputError };
  try {
    await work();
  } catch (error) {
    console.error("Staff action failed", error);
    return { ok: false, error: "Sorry, that didn't work. Please try again." };
  }
  revalidatePath("/");
  return { ok: true };
}

/** Saves the stylist's initials. If the request repeats, this also adds the next one (see lib/recurrence.ts). */
export async function markDone(id: string, initials: string): Promise<StaffResult> {
  const today = todayIn(siteConfig.timeZone);
  const by = cleanInitials(initials);
  return asStaff(
    () => getStore().complete(String(id), by!, (finished) => followUpFor(finished, today)),
    by ? null : INITIALS_ERROR,
  );
}

/** Undo "done". Also takes back the repeat that marking it done added, if it's still waiting. */
export async function markNotDone(id: string): Promise<StaffResult> {
  return asStaff(() => getStore().reopen(String(id)));
}

export async function stopRepeating(id: string): Promise<StaffResult> {
  return asStaff(() => getStore().stopRepeating(String(id)));
}

/** Takes it off the site. The database keeps it, with the stylist's initials and the time. */
export async function deleteRequest(id: string, initials: string): Promise<StaffResult> {
  const by = cleanInitials(initials);
  return asStaff(() => getStore().remove(String(id), by!), by ? null : INITIALS_ERROR);
}

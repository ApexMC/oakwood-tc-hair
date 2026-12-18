import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { siteConfig } from "./config";
import { SENT_COOKIE, SITE_COOKIE, STAFF_COOKIE, passwordsMatch, verifyToken, createToken } from "./tokens";

export { SITE_COOKIE, STAFF_COOKIE };

export function sitePassword(): string | undefined {
  return process.env.SITE_PASSWORD || undefined;
}

export function staffPassword(): string | undefined {
  return process.env.STAFF_PASSWORD || undefined;
}

export async function hasSiteAccess(): Promise<boolean> {
  const password = sitePassword();
  if (!password) return false;
  const token = (await cookies()).get(SITE_COOKIE)?.value;
  return verifyToken(token, "site", password);
}

export async function isStaff(): Promise<boolean> {
  const site = sitePassword();
  const staff = staffPassword();
  if (!site || !staff) return false;
  const store = await cookies();
  return (
    verifyToken(store.get(SITE_COOKIE)?.value, "site", site) &&
    verifyToken(store.get(STAFF_COOKIE)?.value, "staff", staff)
  );
}

/** Use at the top of every Server Action. Actions are public POST endpoints. */
export async function requireSiteAccess(): Promise<void> {
  if (!(await hasSiteAccess())) redirect("/login");
}

export async function requireStaff(): Promise<void> {
  if (!(await isStaff())) throw new Error("Staff login required");
}

const secure = process.env.NODE_ENV === "production";

export async function grantSiteAccess(): Promise<void> {
  const maxAge = siteConfig.siteSessionDays * 24 * 60 * 60;
  (await cookies()).set(SITE_COOKIE, createToken("site", sitePassword()!, maxAge), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge,
  });
}

export async function grantStaff(): Promise<void> {
  const maxAge = siteConfig.staffSessionHours * 60 * 60;
  (await cookies()).set(STAFF_COOKIE, createToken("staff", staffPassword()!, maxAge), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge,
  });
}

export async function revokeStaff(): Promise<void> {
  (await cookies()).delete(STAFF_COOKIE);
}

/**
 * Only staff can see requests. The one exception: the browser that just sent a
 * request may see that one request on the thank-you page, for a few minutes.
 */
const SENT_PATH = "/book/thanks";
const SENT_MINUTES = 15;

export async function rememberSentRequest(id: string): Promise<void> {
  const maxAge = SENT_MINUTES * 60;
  (await cookies()).set(SENT_COOKIE, createToken(`sent:${id}`, sitePassword()!, maxAge), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: SENT_PATH,
    maxAge,
  });
}

export async function justSentRequest(id: string): Promise<boolean> {
  const site = sitePassword();
  if (!site) return false;
  return verifyToken((await cookies()).get(SENT_COOKIE)?.value, `sent:${id}`, site);
}

export { passwordsMatch };

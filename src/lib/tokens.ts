import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed, expiring cookie tokens. No user accounts: a token only proves that
 * this browser once typed the right password. The signature key includes the
 * password itself, so changing a password logs everyone out of that level.
 *
 * Kept free of next/headers so proxy.ts can import it too.
 */

export const SITE_COOKIE = "oakwood_site";
export const STAFF_COOKIE = "oakwood_staff";
/** Lets the browser that just sent a request see it on the thank-you page. */
export const SENT_COOKIE = "oakwood_sent";

type Scope = "site" | "staff" | `sent:${string}`;

function sign(scope: Scope, password: string, expires: number): string {
  const key = `${process.env.SESSION_SECRET ?? ""}\u0000${password}`;
  return createHmac("sha256", key).update(`${scope}.${expires}`).digest("base64url");
}

export function createToken(scope: Scope, password: string, maxAgeSeconds: number): string {
  const expires = Math.floor(Date.now() / 1000) + maxAgeSeconds;
  return `${expires}.${sign(scope, password, expires)}`;
}

export function verifyToken(token: string | undefined, scope: Scope, password: string): boolean {
  if (!token) return false;
  const [expiresText, signature] = token.split(".");
  const expires = Number(expiresText);
  if (!signature || !Number.isInteger(expires) || expires < Date.now() / 1000) return false;
  return safeEqual(signature, sign(scope, password, expires));
}

/** Constant-time compare so response timing doesn't leak the password. */
export function passwordsMatch(given: string, expected: string): boolean {
  return safeEqual(given, expected);
}

function safeEqual(a: string, b: string): boolean {
  // Hash both sides first so the lengths always match.
  const ha = createHmac("sha256", "compare").update(a).digest();
  const hb = createHmac("sha256", "compare").update(b).digest();
  return timingSafeEqual(ha, hb);
}

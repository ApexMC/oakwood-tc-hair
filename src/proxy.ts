import { NextResponse, type NextRequest } from "next/server";
import { SITE_COOKIE, verifyToken } from "@/lib/tokens";

/**
 * The whole site sits behind the shared site password. This is the first
 * gate; every Server Action and page checks again on its own.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  const password = process.env.SITE_PASSWORD;
  const token = request.cookies.get(SITE_COOKIE)?.value;
  if (password && verifyToken(token, "site", password)) return NextResponse.next();

  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except Next.js build files and the browser-tab icon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)"],
};

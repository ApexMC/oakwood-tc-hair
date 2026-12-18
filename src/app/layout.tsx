import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import { hasSiteAccess, isStaff } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { staffLogout } from "./actions";
import { TextSizeControl, type TextSize } from "@/components/text-size-control";
import "./globals.css";

// Designed by the Braille Institute for readers with low vision.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  // Next has no size-matching data for this font yet; fall back to system fonts as-is.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: siteConfig.name,
  description: "Request a hair appointment with the visiting stylist.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1e3a8a",
};

const TEXT_SIZES: TextSize[] = ["normal", "large", "xlarge"];

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const saved = (await cookies()).get("text-size")?.value as TextSize | undefined;
  const textSize: TextSize = saved && TEXT_SIZES.includes(saved) ? saved : "normal";
  const [signedIn, staff] = await Promise.all([hasSiteAccess(), isStaff()]);

  return (
    <html lang="en" data-text-size={textSize} className={atkinson.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a
          href="#main"
          className="sr-only rounded-lg bg-white px-4 py-3 font-bold focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
        >
          Skip to main content
        </a>

        <header className="on-dark bg-blue-900 text-white">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4">
            <Link href="/" className="flex items-center gap-3 rounded-md text-2xl font-bold leading-tight">
              <span aria-hidden="true" className="text-3xl">✂</span>
              {siteConfig.name}
            </Link>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {signedIn && !staff && (
                <Link
                  href="/staff"
                  className="flex min-h-12 items-center rounded-lg border-2 border-white bg-white px-5 text-lg font-extrabold text-blue-900 shadow-md hover:bg-blue-50"
                >
                  Stylist login
                </Link>
              )}
              <TextSizeControl initial={textSize} />
            </div>
          </div>
        </header>

        {staff && (
          <div className="border-b-4 border-amber-500 bg-amber-200">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="text-lg">
                <strong>Staff mode is on.</strong> You can see requests, mark them done or delete them.
              </p>
              <form action={staffLogout}>
                <button
                  type="submit"
                  className="min-h-12 rounded-lg border-2 border-gray-900 bg-white px-4 py-2 font-bold hover:bg-gray-100"
                >
                  Leave staff mode
                </button>
              </form>
            </div>
          </div>
        )}

        <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          {children}
        </main>

        {signedIn && !staff && (
          <footer className="border-t-2 border-gray-300 bg-white">
            <div className="mx-auto max-w-4xl px-4 py-5">
              <Link href="/staff" className="inline-block rounded-md py-2 text-lg font-semibold text-blue-800 underline underline-offset-4">
                Stylist or staff? Log in here
              </Link>
            </div>
          </footer>
        )}
      </body>
    </html>
  );
}

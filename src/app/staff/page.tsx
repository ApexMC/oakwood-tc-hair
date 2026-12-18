import Link from "next/link";
import { isStaff, requireSiteAccess } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { PasswordForm } from "@/components/password-form";
import { staffLogin } from "../actions";

export const metadata = { title: "Staff login" };

export default async function StaffPage() {
  await requireSiteAccess();
  const staff = await isStaff();

  return (
    <div className="mx-auto max-w-xl rounded-2xl border-2 border-gray-300 bg-white p-6 shadow-sm sm:p-10">
      <h1 className="text-4xl font-bold">Staff login</h1>
      {staff ? (
        <>
          <p className="mt-3 text-xl">You&apos;re already in staff mode.</p>
          <Link
            href="/"
            className="mt-8 flex min-h-16 items-center justify-center rounded-xl bg-blue-800 px-6 text-2xl font-bold text-white hover:bg-blue-900"
          >
            Go to requests
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-xl">
            For stylists and staff only. Staff can see the requests, mark them done and delete them. Staff mode turns
            off by itself after {siteConfig.staffSessionHours} hours.
          </p>
          <div className="mt-8">
            <PasswordForm action={staffLogin} label="Staff password" buttonText="Log in as staff" />
          </div>
          <Link href="/" className="mt-6 inline-block rounded-md py-2 text-lg font-semibold text-blue-800 underline underline-offset-4">
            ← Back
          </Link>
        </>
      )}
    </div>
  );
}

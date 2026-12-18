import { redirect } from "next/navigation";
import { hasSiteAccess, sitePassword } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { PasswordForm } from "@/components/password-form";
import { siteLogin } from "../actions";

export const metadata = { title: "Enter password" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const destination = safeNext(Array.isArray(next) ? next[0] : next);
  if (await hasSiteAccess()) redirect(destination);

  return (
    <div className="mx-auto max-w-xl rounded-2xl border-2 border-gray-300 bg-white p-6 shadow-sm sm:p-10">
      <h1 className="text-4xl font-bold">Welcome</h1>
      <p className="mt-3 text-xl">Please type the password to request a hair appointment.</p>
      <p className="mt-2 text-lg text-gray-700">Stylists and staff: type the staff password to see the requests.</p>

      {sitePassword() ? (
        <div className="mt-8">
          <PasswordForm action={siteLogin} label="Password" buttonText="Continue" next={destination} />
        </div>
      ) : (
        <p role="alert" className="mt-8 rounded-lg border-2 border-red-700 bg-red-50 p-4 text-lg font-bold text-red-800">
          This website&apos;s password hasn&apos;t been set up yet. Please ask the person who manages it.
        </p>
      )}

      <p className="mt-8 text-lg text-gray-700">Don&apos;t know the password? Ask the nurses&apos; station.</p>
    </div>
  );
}

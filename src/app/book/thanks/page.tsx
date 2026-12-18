import Link from "next/link";
import { isStaff, justSentRequest, requireSiteAccess } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { RequestDetails } from "@/components/request-details";

export const metadata = { title: "Request sent" };

export default async function ThanksPage({ searchParams }: PageProps<"/book/thanks">) {
  await requireSiteAccess();
  const { id } = await searchParams;
  const staff = await isStaff();
  // Staff can see any request. Anyone else sees only the one this browser just sent.
  const allowed = typeof id === "string" && (staff || (await justSentRequest(id)));
  const request = allowed ? await getStore().get(id) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border-4 border-green-700 bg-white p-6 shadow-sm sm:p-10">
        <p aria-hidden="true" className="flex size-20 items-center justify-center rounded-full bg-green-700 text-5xl text-white">
          ✓
        </p>
        <h1 className="mt-5 text-4xl font-bold sm:text-5xl">Request sent!</h1>
        <p className="mt-3 text-xl">The stylist will see this request and fit it in.</p>

        {request && (
          <div className="mt-6 rounded-xl bg-gray-100 p-5">
            <p className="text-2xl font-bold">{request.residentName}</p>
            <div className="mt-3">
              <RequestDetails request={request} />
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link
          href="/book"
          className="flex min-h-20 items-center justify-center rounded-xl bg-blue-800 px-6 text-center text-2xl font-bold text-white hover:bg-blue-900"
        >
          Request another
        </Link>
        <Link
          href="/"
          className="flex min-h-20 items-center justify-center rounded-xl border-2 border-gray-600 bg-white px-6 text-center text-2xl font-bold hover:bg-gray-100"
        >
          {staff ? "See all requests" : "Done"}
        </Link>
      </div>
    </div>
  );
}

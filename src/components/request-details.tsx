import type { HairRequest } from "@/lib/store";
import { repeatLabel } from "@/lib/recurrence";
import { weekRangeLabel } from "@/lib/weeks";

/** The facts of one request, as a definition list. Shared by the list and the thank-you page. */
export function RequestDetails({ request }: { request: HairRequest }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-lg sm:grid-cols-[auto_1fr]">
      <dt className="font-bold text-gray-700">Service</dt>
      <dd>{request.services.join(", ")}</dd>
      <dt className="font-bold text-gray-700">Hall</dt>
      <dd>{request.hall}</dd>
      <dt className="font-bold text-gray-700">Week</dt>
      <dd>{request.weekStart ? weekRangeLabel(request.weekStart) : "Any week"}</dd>
      <dt className="font-bold text-gray-700">Repeats</dt>
      <dd>
        {request.repeatWeeks
          ? `${repeatLabel(request.repeatWeeks)}. The next one is added each time the stylist finishes one.`
          : "No, just once"}
      </dd>
      {request.notes && (
        <>
          <dt className="font-bold text-gray-700">Notes</dt>
          <dd className="whitespace-pre-line break-words">{request.notes}</dd>
        </>
      )}
    </dl>
  );
}

import Link from "next/link";
import { isStaff, requireSiteAccess } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { formatWhen, hallLabel } from "@/lib/format";
import { nextWeekIfDoneOn, repeatLabel } from "@/lib/recurrence";
import { matchesSearch } from "@/lib/search";
import { getStore, type HairRequest } from "@/lib/store";
import { todayIn, weekHasPassed, weekHeading, weekRangeLabel } from "@/lib/weeks";
import { AutoRefresh } from "@/components/auto-refresh";
import { SearchBox } from "@/components/search-box";
import { StaffControls } from "@/components/staff-controls";

type Group = { key: string; heading: string; passed: boolean; requests: HairRequest[] };

export default async function HomePage({ searchParams }: PageProps<"/">) {
  await requireSiteAccess();
  const { view, q } = await searchParams;
  const showDone = view === "done";
  const query = (typeof q === "string" ? q : "").trim().slice(0, 100);
  const [all, staff] = await Promise.all([getStore().list(), isStaff()]);
  const today = todayIn(siteConfig.timeZone);

  const waiting = all.filter((r) => r.status === "open");
  const done = all
    .filter((r) => r.status === "done")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const matches = (r: HairRequest) => matchesSearch(r, query, today, siteConfig.timeZone);
  const waitingShown = query ? waiting.filter(matches) : waiting;
  const doneShown = query ? done.filter(matches) : done;
  const withQuery = (base: string) => (query ? `${base}${base.includes("?") ? "&" : "?"}q=${encodeURIComponent(query)}` : base);

  return (
    <>
      <AutoRefresh />

      <Link
        href="/book"
        className="flex min-h-24 items-center justify-center gap-4 rounded-2xl bg-blue-800 px-6 py-5 text-center text-3xl font-bold text-white shadow-md hover:bg-blue-900 sm:text-4xl"
      >
        <span aria-hidden="true" className="text-4xl sm:text-5xl">+</span>
        Request a hair appointment
      </Link>

      <h1 className="mt-12 text-4xl font-bold">Appointment requests</h1>

      <div className="mt-5 rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-sm sm:p-6">
        <SearchBox initialQuery={query} view={showDone ? "done" : "waiting"} />
      </div>

      <nav aria-label="Which requests to show" className="mt-5 grid grid-cols-2 gap-3 sm:max-w-xl">
        <Tab href={withQuery("/")} active={!showDone}>
          Waiting ({waitingShown.length})
        </Tab>
        <Tab href={withQuery("/?view=done")} active={showDone}>
          Done ({doneShown.length})
        </Tab>
      </nav>

      {query && (
        <p role="status" className="mt-5 text-xl">
          Showing requests that match <strong>&ldquo;{query}&rdquo;</strong>:{" "}
          {waitingShown.length} waiting, {doneShown.length} done.
        </p>
      )}

      <div className="mt-8">
        {showDone ? (
          <DoneList
            requests={doneShown}
            followUps={followUpsByParent(waiting)}
            staff={staff}
            today={today}
            query={query}
          />
        ) : (
          <WaitingList groups={groupByWeek(waitingShown, today)} staff={staff} today={today} query={query} />
        )}
      </div>
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-16 items-center justify-center rounded-xl border-2 px-4 text-xl font-bold ${
        active ? "border-gray-900 bg-gray-900 text-white" : "border-gray-600 bg-white text-gray-900 hover:bg-gray-100"
      }`}
    >
      {children}
    </Link>
  );
}

/** Requests with a week come first (soonest week first), then "any week". Oldest request first inside each. */
function groupByWeek(requests: HairRequest[], today: string): Group[] {
  const byWeek = new Map<string, HairRequest[]>();
  for (const request of requests) {
    const key = request.weekStart ?? "any";
    byWeek.set(key, [...(byWeek.get(key) ?? []), request]);
  }
  return [...byWeek.entries()]
    .sort(([a], [b]) => (a === "any" ? 1 : b === "any" ? -1 : a.localeCompare(b)))
    .map(([key, list]) => ({
      key,
      heading: key === "any" ? "Any week (no preference)" : weekHeading(key, today),
      passed: key !== "any" && weekHasPassed(key, today),
      requests: list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }));
}

/** Waiting repeats, keyed by the finished request that added them. */
function followUpsByParent(waiting: HairRequest[]): Map<string, HairRequest> {
  return new Map(waiting.filter((r) => r.createdFrom).map((r) => [r.createdFrom!, r]));
}

function WaitingList({ groups, staff, today, query }: { groups: Group[]; staff: boolean; today: string; query: string }) {
  if (groups.length === 0) {
    return <Empty>{query ? <>No waiting requests match &ldquo;{query}&rdquo;.</> : "No one is waiting right now."}</Empty>;
  }
  return (
    <div className="space-y-10">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`week-${group.key}`}>
          <h2 id={`week-${group.key}`} className="text-2xl font-bold sm:text-3xl">
            {group.heading}
            <span className="ml-3 whitespace-nowrap text-xl font-semibold text-gray-700">
              {group.requests.length} {group.requests.length === 1 ? "request" : "requests"}
            </span>
          </h2>
          {group.passed && (
            <p className="mt-2 inline-block rounded-lg bg-amber-200 px-3 py-1 text-lg font-bold">
              This week has already passed
            </p>
          )}
          <ul className="mt-4 space-y-4">
            {group.requests.map((request) => (
              <RequestCard key={request.id} request={request} staff={staff} today={today} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function DoneList({
  requests,
  followUps,
  staff,
  today,
  query,
}: {
  requests: HairRequest[];
  followUps: Map<string, HairRequest>;
  staff: boolean;
  today: string;
  query: string;
}) {
  if (requests.length === 0) {
    return <Empty>{query ? <>No finished appointments match &ldquo;{query}&rdquo;.</> : "No finished appointments yet."}</Empty>;
  }
  return (
    <ul className="space-y-4">
      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          staff={staff}
          today={today}
          followUp={followUps.get(request.id)}
          showWeek
        />
      ))}
    </ul>
  );
}

function RequestCard({
  request,
  staff,
  today,
  followUp,
  showWeek,
}: {
  request: HairRequest;
  staff: boolean;
  today: string;
  /** For a finished repeat: the next copy that's now waiting. */
  followUp?: HairRequest;
  showWeek?: boolean;
}) {
  const isDone = request.status === "done";
  return (
    <li
      className={`rounded-2xl border-2 bg-white p-5 shadow-sm sm:p-6 ${isDone ? "border-green-700" : "border-gray-300"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-2xl font-bold sm:text-3xl">{request.residentName}</h3>
        <span className="rounded-lg bg-gray-900 px-3 py-1 text-xl font-bold text-white">{hallLabel(request.hall)}</span>
      </div>

      <ul aria-label="Services" className="mt-3 flex flex-wrap gap-2">
        {request.services.map((service) => (
          <li key={service} className="rounded-full border-2 border-blue-800 bg-blue-50 px-4 py-1 text-lg font-bold text-blue-900">
            {service}
          </li>
        ))}
      </ul>

      {request.repeatWeeks && (
        <p className="mt-3">
          <span className="inline-block rounded-lg border-2 border-purple-800 bg-purple-50 px-3 py-1 text-lg font-bold text-purple-900">
            <span aria-hidden="true">↻ </span>
            Repeats {repeatLabel(request.repeatWeeks).toLowerCase()}
          </span>
        </p>
      )}

      {isDone && followUp && (
        <p className="mt-3 text-lg">
          <span aria-hidden="true">↻ </span>
          Next one added for{" "}
          <strong>{followUp.weekStart ? weekRangeLabel(followUp.weekStart) : "any week"}</strong>.
        </p>
      )}

      {showWeek && (
        <p className="mt-3 text-lg">
          <span className="font-bold">Week: </span>
          {request.weekStart ? weekRangeLabel(request.weekStart) : "Any week"}
        </p>
      )}

      {request.notes && (
        <p className="mt-3 whitespace-pre-line break-words rounded-lg bg-yellow-50 p-3 text-lg">
          <span className="font-bold">Notes: </span>
          {request.notes}
        </p>
      )}

      <p className="mt-3 text-base text-gray-700">
        Requested {formatWhen(request.createdAt)}
        {isDone && request.completedAt && (
          <>
            {" · "}
            <strong className="text-green-800">
              Done {formatWhen(request.completedAt)}
              {request.completedBy && ` by ${request.completedBy}`}
            </strong>
          </>
        )}
      </p>

      {staff && (
        <StaffControls
          id={request.id}
          status={request.status}
          residentName={request.residentName}
          hall={request.hall}
          services={request.services}
          repeats={Boolean(request.repeatWeeks)}
          nextWeekLabel={request.repeatWeeks ? weekRangeLabel(nextWeekIfDoneOn(request, request.repeatWeeks, today)) : undefined}
        />
      )}
    </li>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border-2 border-dashed border-gray-400 bg-white p-8 text-center text-xl text-gray-700">
      {children}
    </p>
  );
}

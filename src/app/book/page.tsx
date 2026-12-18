import { requireSiteAccess } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { todayIn, upcomingWeeks } from "@/lib/weeks";
import { BookingForm } from "./booking-form";

export const metadata = { title: "Request an appointment" };

export default async function BookPage() {
  await requireSiteAccess();
  const weeks = upcomingWeeks(todayIn(siteConfig.timeZone), siteConfig.weeksToOffer);

  return (
    <>
      <h1 className="text-4xl font-bold sm:text-5xl">Request a hair appointment</h1>
      <p className="mt-3 text-xl">
        Answer the questions below, then press <strong>Send request</strong> at the bottom.
      </p>
      <BookingForm services={[...siteConfig.services]} weeks={weeks} repeatOptions={[...siteConfig.repeatOptions]} />
    </>
  );
}

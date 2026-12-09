import { Suspense } from "react";
import { connection } from "next/server";
import { FlightSearch } from "@/components/search/FlightSearch";
import { Skeleton } from "@/components/ui/feedback";
import { addDays, todayIso } from "@/shared/date-utils";
import { flightSearchQuerySchema } from "@/shared/schemas";

/**
 * The heading is static, so Next.js can prerender it at build time.
 * The search section depends on the URL and on today's date, so it
 * renders per request inside a Suspense boundary.
 */
export default function SearchPage({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Find the cheapest day to fly</h1>
        <p className="mt-1 text-slate-600">
          Compare the lowest fare for every day in a date range, then track routes you&apos;re watching.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-24 w-full" />}>
        <SearchSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/**
 * A server component: reads the search from the URL and hands it to the
 * client component. It doesn't fetch flights itself; the browser does
 * that through /api/flights, so all data goes through the BFF.
 */
async function SearchSection({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // "Today" must be the date of the request, not the date of the build.
  await connection();
  const params = await searchParams;

  const parsed = flightSearchQuerySchema.safeParse({
    origin: params.origin,
    destination: params.destination,
    departFrom: params.departFrom,
    departTo: params.departTo,
  });

  const today = todayIso();
  const defaults = {
    origin: "SEA",
    destination: "JFK",
    departFrom: addDays(today, 21),
    departTo: addDays(today, 34),
  };

  return <FlightSearch query={parsed.success ? parsed.data : null} defaults={defaults} today={today} />;
}

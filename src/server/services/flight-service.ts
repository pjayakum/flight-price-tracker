import "server-only";
import { eachDay, maxDate, todayIso } from "@/shared/date-utils";
import type {
  DailyLowestFare,
  FlightOffer,
  FlightSearchQuery,
  FlightSearchResult,
  TrackedRouteInput,
  TrackedRouteSummary,
  TrackedSummaryResponse,
} from "@/shared/types";
import type { FlightDataProvider } from "../providers/flight-provider";
import { assessConnectionRisk } from "./connection-risk";

/**
 * Business logic. It depends on the FlightDataProvider interface, never on
 * a specific provider, so it works the same with mock or real data, and
 * tests can pass in a tiny fake provider.
 *
 * Input is already validated by the route handler before it gets here.
 */
export function createFlightService(provider: FlightDataProvider, now: () => Date = () => new Date()) {
  async function search(query: FlightSearchQuery): Promise<FlightSearchResult> {
    const offers = await provider.searchFlights(query);
    return {
      query,
      // The provider gives facts; the service adds its judgement of each connection.
      offers: sortByPriceThenTime(offers).map((offer) => ({ ...offer, connectionRisk: assessConnectionRisk(offer) })),
      dailyLowest: computeDailyLowest(query, offers),
      dataSource: provider.dataSource,
      generatedAt: now().toISOString(),
    };
  }

  async function summarizeTracked(routes: TrackedRouteInput[]): Promise<TrackedSummaryResponse> {
    const today = todayIso(now());

    // allSettled, not all: if one route's lookup fails, the others still
    // return, and that one route shows its own error in the UI.
    const results = await Promise.allSettled(
      routes.map((route) => summarizeOne(route, today)),
    );

    const summaries = results.map((result, i): TrackedRouteSummary =>
      result.status === "fulfilled"
        ? result.value
        : { id: routes[i].id, status: "error", message: "Couldn't load the price for this route" },
    );
    return { summaries, dataSource: provider.dataSource };
  }

  async function summarizeOne(route: TrackedRouteInput, today: string): Promise<TrackedRouteSummary> {
    if (route.departTo < today) return { id: route.id, status: "expired" };

    // Only look at dates that are still bookable.
    const offers = await provider.searchFlights({ ...route, departFrom: maxDate(route.departFrom, today) });
    const cheapest = sortByPriceThenTime(offers)[0];
    return {
      id: route.id,
      status: "ok",
      lowest: cheapest?.price ?? null,
      cheapestDate: cheapest?.departureDate ?? null,
    };
  }

  return { search, summarizeTracked };
}

export type FlightService = ReturnType<typeof createFlightService>;

/** Copies before sorting: `.sort()` mutates the array it's given. */
export function sortByPriceThenTime<T extends FlightOffer>(offers: T[]): T[] {
  return [...offers].sort(
    (a, b) =>
      a.price.amountMinor - b.price.amountMinor ||
      a.departureDate.localeCompare(b.departureDate) ||
      a.departureTime.localeCompare(b.departureTime),
  );
}

/**
 * One entry for every day in the range, including days with no flights
 * (lowest: null), so the chart has no missing days.
 */
export function computeDailyLowest(query: FlightSearchQuery, offers: FlightOffer[]): DailyLowestFare[] {
  return eachDay(query.departFrom, query.departTo).map((date) => {
    const sameDay = offers.filter((o) => o.departureDate === date);
    const lowest = sameDay.reduce<FlightOffer | null>(
      (min, o) => (min === null || o.price.amountMinor < min.price.amountMinor ? o : min),
      null,
    );
    return { date, lowest: lowest?.price ?? null, offerCount: sameDay.length };
  });
}

import "server-only";
import { findAirport, type Airport } from "@/shared/airports";
import { dayOfWeek, daysBetween, eachDay, todayIso } from "@/shared/date-utils";
import type { Carrier, DataSource, FlightOffer, FlightSearchQuery, IsoDate } from "@/shared/types";
import { ProviderError, type FlightDataProvider } from "../flight-provider";
import { createRandom, randomInt } from "./seeded-random";

/**
 * Made-up airlines with obviously placeholder codes. Real airline names
 * next to invented prices could mislead someone into thinking they're real.
 */
const CARRIERS: readonly Carrier[] = [
  { code: "X1", name: "Cascade Air" },
  { code: "X2", name: "Summit Airways" },
  { code: "X3", name: "Pacific Crest" },
  { code: "X4", name: "Northstar Jet" },
];

/** Fridays and Sundays cost more; midweek is cheapest. Index 0 = Sunday. */
const DAY_OF_WEEK_FACTOR = [1.15, 1.0, 0.88, 0.88, 1.0, 1.18, 0.95];

export interface MockFlightProviderOptions {
  /** Fake network delay, so the loading state is visible in development. */
  latencyMs?: number;
  /** Injected so tests can fix "today". Fares rise as departure gets closer. */
  now?: () => Date;
}

/**
 * Generates believable but fake fares. Same route + date gives the same
 * flights every time, and prices follow a few real-world patterns:
 * longer routes cost more, weekends cost more, and fares climb in the
 * last three weeks before departure.
 */
export class MockFlightProvider implements FlightDataProvider {
  readonly dataSource: DataSource = { name: "Mock flight data", isSampleData: true };

  private readonly latencyMs: number;
  private readonly now: () => Date;

  constructor(options: MockFlightProviderOptions = {}) {
    this.latencyMs = options.latencyMs ?? 0;
    this.now = options.now ?? (() => new Date());
  }

  async searchFlights(query: FlightSearchQuery): Promise<FlightOffer[]> {
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    }

    const origin = findAirport(query.origin);
    const destination = findAirport(query.destination);
    if (!origin || !destination) {
      // Validation should catch this first; this is a safety net.
      throw new ProviderError(`Unknown airport in ${query.origin}-${query.destination}`);
    }

    const today = todayIso(this.now());
    return eachDay(query.departFrom, query.departTo).flatMap((date) =>
      this.offersForDay(origin, destination, date, today),
    );
  }

  private offersForDay(origin: Airport, destination: Airport, date: IsoDate, today: IsoDate): FlightOffer[] {
    const miles = distanceMiles(origin, destination);
    const routeFactor = 0.85 + createRandom(`${origin.code}-${destination.code}`)() * 0.35;
    const random = createRandom(`${origin.code}-${destination.code}-${date}`);
    const dayFactor = DAY_OF_WEEK_FACTOR[dayOfWeek(date)] * (0.92 + random() * 0.16);
    const urgencyFactor = advancePurchaseFactor(daysBetween(today, date));
    const baseUsd = (59 + 0.12 * miles) * routeFactor * dayFactor * urgencyFactor;

    const count = randomInt(random, 3, 6);
    const offers: FlightOffer[] = [];

    for (let i = 0; i < count; i++) {
      const carrier = CARRIERS[randomInt(random, 0, CARRIERS.length - 1)];
      const oneStopChance = miles < 700 ? 0 : miles > 2000 ? 0.55 : 0.4;
      const stops = random() < oneStopChance ? 1 : 0;

      const flyingMinutes = Math.round(40 + miles * 0.12);
      const layoverMinutes = stops ? randomInt(random, 60, 150) + 30 : 0;
      const durationMinutes = flyingMinutes + layoverMinutes;

      // Departures between 06:00 and 22:30, in 5-minute steps.
      const departureMinutes = randomInt(random, 72, 270) * 5;
      const timezoneShift = (destination.utcOffsetHours - origin.utcOffsetHours) * 60;
      const arrivalMinutes = departureMinutes + durationMinutes + timezoneShift;

      const stopFactor = stops ? 0.85 : 1.1;
      const offerNoise = 0.9 + random() * 0.25;
      const priceUsd = baseUsd * stopFactor * offerNoise;

      offers.push({
        id: `${origin.code}-${destination.code}-${date}-${i}`,
        origin: origin.code,
        destination: destination.code,
        departureDate: date,
        departureTime: formatClock(departureMinutes),
        arrivalTime: formatClock(arrivalMinutes),
        arrivalDayOffset: Math.floor(arrivalMinutes / (24 * 60)),
        carrier,
        flightNumber: `${carrier.code} ${randomInt(random, 100, 2999)}`,
        stops,
        durationMinutes,
        price: { amountMinor: Math.round(priceUsd * 100), currency: "USD" },
      });
    }

    return offers;
  }
}

/** Fares go up in the last three weeks before departure. */
function advancePurchaseFactor(daysOut: number): number {
  if (daysOut <= 3) return 1.45;
  if (daysOut <= 7) return 1.3;
  if (daysOut <= 14) return 1.15;
  if (daysOut <= 21) return 1.05;
  return 1;
}

/** Great-circle (haversine) distance between two airports. */
function distanceMiles(a: Airport, b: Airport): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(h));
}

/** Minutes since midnight → "HH:mm", wrapping past midnight. */
function formatClock(totalMinutes: number): string {
  const minutesInDay = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(minutesInDay / 60)).padStart(2, "0");
  const mm = String(minutesInDay % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Domain types shared by the browser and the server.
 * Nothing in here depends on React, Next.js or any data source.
 */

/** A calendar date with no time or timezone, e.g. "2027-01-15". */
export type IsoDate = string;

/**
 * Money in minor units (cents) as an integer, so we never do
 * floating-point math on prices (0.1 + 0.2 !== 0.3).
 */
export interface Money {
  amountMinor: number;
  currency: "USD";
}

export interface FlightSearchQuery {
  /** IATA airport code, e.g. "SEA". */
  origin: string;
  destination: string;
  departFrom: IsoDate;
  departTo: IsoDate;
}

export interface Carrier {
  code: string;
  name: string;
}

/** A stop between flights: where, for how long, and whether it runs overnight. */
export interface Connection {
  /** IATA code of the connecting airport. */
  airport: string;
  layoverMinutes: number;
  /** True when the layover runs past midnight at the connecting airport. */
  overnight: boolean;
}

export interface FlightOffer {
  id: string;
  origin: string;
  destination: string;
  departureDate: IsoDate;
  /** "HH:mm", local time at the origin airport. */
  departureTime: string;
  /** "HH:mm", local time at the destination airport. */
  arrivalTime: string;
  /** 0 = same day, 1 = arrives the next day ("+1" on airline sites). */
  arrivalDayOffset: number;
  carrier: Carrier;
  flightNumber: string;
  /** Always equals connections.length; kept because it's what people scan for. */
  stops: number;
  /** Empty for nonstop flights. */
  connections: Connection[];
  durationMinutes: number;
  price: Money;
}

export type RiskLevel = "none" | "low" | "medium" | "high";

export type RiskReasonCode = "TIGHT_CONNECTION" | "SHORT_AT_BIG_HUB" | "OVERNIGHT" | "LONG_LAYOVER" | "WINTER_WEATHER";

export interface ConnectionRisk {
  /** The highest level among the reasons; "none" when there are no reasons. */
  level: RiskLevel;
  /** A code for logic and tests, and a message for people. */
  reasons: { code: RiskReasonCode; level: Exclude<RiskLevel, "none">; message: string }[];
}

/**
 * An offer after the service has judged it. The provider supplies facts
 * (FlightOffer); the service adds opinions (connectionRisk). That way a real
 * flight API would get the same warnings without any extra work.
 */
export interface RatedFlightOffer extends FlightOffer {
  connectionRisk: ConnectionRisk;
}

export interface DailyLowestFare {
  date: IsoDate;
  /** null when there are no flights that day. */
  lowest: Money | null;
  offerCount: number;
}

/** Where the data came from. The UI shows a "Sample data" badge from this. */
export interface DataSource {
  name: string;
  isSampleData: boolean;
}

export interface FlightSearchResult {
  query: FlightSearchQuery;
  /** Sorted by price, cheapest first. Feeds the list. */
  offers: RatedFlightOffer[];
  /** One entry per day in the range. Feeds the chart. */
  dailyLowest: DailyLowestFare[];
  dataSource: DataSource;
  generatedAt: string;
}

/** A route the user is watching. Stored in the browser's localStorage. */
export interface TrackedRoute extends FlightSearchQuery {
  id: string;
  createdAt: string;
  /** The lowest fare when the user saved it, so we can show the change since. */
  priceWhenSaved: Money | null;
}

/** What the browser sends to POST /api/tracked: only what the server needs. */
export type TrackedRouteInput = Pick<
  TrackedRoute,
  "id" | "origin" | "destination" | "departFrom" | "departTo"
>;

export type TrackedRouteSummary =
  | {
      id: string;
      status: "ok";
      lowest: Money | null;
      cheapestDate: IsoDate | null;
    }
  /** Every date in the range has already passed. */
  | { id: string; status: "expired" }
  /** The data source failed for this one route; the others still return. */
  | { id: string; status: "error"; message: string };

export interface TrackedSummaryResponse {
  summaries: TrackedRouteSummary[];
  dataSource: DataSource;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "PROVIDER_ERROR"
  | "INTERNAL_ERROR";

/** Every error from our API has this shape. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    /** Field name → messages, for validation errors. */
    fieldErrors?: Record<string, string[]>;
  };
}

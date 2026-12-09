import "server-only";
import type { DataSource, FlightOffer, FlightSearchQuery } from "@/shared/types";

/**
 * The "port": the only thing the rest of the app knows about where flight
 * data comes from. The mock provider implements it today. A real API
 * (Amadeus, Duffel, …) would be one more class implementing this same
 * interface, chosen in `server/container.ts`.
 */
export interface FlightDataProvider {
  readonly dataSource: DataSource;
  searchFlights(query: FlightSearchQuery): Promise<FlightOffer[]>;
}

/**
 * Thrown when the data source fails (timeout, outage, bad response).
 * The API turns it into a 502 so the UI can say "try again" instead of
 * blaming the user's input.
 */
export class ProviderError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ProviderError";
  }
}

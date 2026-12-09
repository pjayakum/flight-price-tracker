import type { FlightSearchQuery } from "@/shared/types";

/**
 * Turns a search into a URL query string. Picks the four fields on
 * purpose: callers may pass a larger object (like a TrackedRoute) and
 * its other fields don't belong in the URL.
 */
export function toSearchParams({ origin, destination, departFrom, departTo }: FlightSearchQuery): string {
  return new URLSearchParams({ origin, destination, departFrom, departTo }).toString();
}

/**
 * The airports the app supports. Static reference data, so it lives in
 * `shared/`: the search form needs it for its dropdowns and the server
 * needs it to validate requests.
 *
 * `utcOffsetHours` is the standard-time offset. Daylight saving is ignored
 * on purpose to keep the sample data simple; a real provider returns
 * local times itself.
 */
export interface Airport {
  code: string;
  city: string;
  name: string;
  lat: number;
  lon: number;
  utcOffsetHours: number;
  /** A large, busy hub where connections take longer (used by the connection-risk rules). */
  isLargeHub?: boolean;
  /** Snow and ice regularly delay flights here in winter (used by the connection-risk rules). */
  hasWinterWeather?: boolean;
}

export const AIRPORTS: readonly Airport[] = [
  { code: "ANC", city: "Anchorage", name: "Ted Stevens Anchorage Intl", lat: 61.17, lon: -149.99, utcOffsetHours: -9, hasWinterWeather: true },
  { code: "ATL", city: "Atlanta", name: "Hartsfield–Jackson Atlanta Intl", lat: 33.64, lon: -84.43, utcOffsetHours: -5, isLargeHub: true },
  { code: "BOS", city: "Boston", name: "Logan Intl", lat: 42.36, lon: -71.01, utcOffsetHours: -5, hasWinterWeather: true },
  { code: "DEN", city: "Denver", name: "Denver Intl", lat: 39.86, lon: -104.67, utcOffsetHours: -7, isLargeHub: true, hasWinterWeather: true },
  { code: "DFW", city: "Dallas–Fort Worth", name: "Dallas Fort Worth Intl", lat: 32.9, lon: -97.04, utcOffsetHours: -6, isLargeHub: true },
  { code: "HNL", city: "Honolulu", name: "Daniel K. Inouye Intl", lat: 21.32, lon: -157.92, utcOffsetHours: -10 },
  { code: "JFK", city: "New York", name: "John F. Kennedy Intl", lat: 40.64, lon: -73.78, utcOffsetHours: -5, isLargeHub: true },
  { code: "LAS", city: "Las Vegas", name: "Harry Reid Intl", lat: 36.08, lon: -115.15, utcOffsetHours: -8 },
  { code: "LAX", city: "Los Angeles", name: "Los Angeles Intl", lat: 33.94, lon: -118.41, utcOffsetHours: -8, isLargeHub: true },
  { code: "ORD", city: "Chicago", name: "O'Hare Intl", lat: 41.97, lon: -87.91, utcOffsetHours: -6, isLargeHub: true, hasWinterWeather: true },
  { code: "PDX", city: "Portland", name: "Portland Intl", lat: 45.59, lon: -122.6, utcOffsetHours: -8 },
  { code: "PHX", city: "Phoenix", name: "Phoenix Sky Harbor Intl", lat: 33.43, lon: -112.01, utcOffsetHours: -7 },
  { code: "SAN", city: "San Diego", name: "San Diego Intl", lat: 32.73, lon: -117.19, utcOffsetHours: -8 },
  { code: "SEA", city: "Seattle", name: "Seattle–Tacoma Intl", lat: 47.45, lon: -122.31, utcOffsetHours: -8 },
  { code: "SFO", city: "San Francisco", name: "San Francisco Intl", lat: 37.62, lon: -122.38, utcOffsetHours: -8 },
];

const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));

export function findAirport(code: string): Airport | undefined {
  return BY_CODE.get(code.toUpperCase());
}

export function isSupportedAirport(code: string): boolean {
  return BY_CODE.has(code.toUpperCase());
}

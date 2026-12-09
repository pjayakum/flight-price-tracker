import { afterEach, describe, expect, it, vi } from "vitest";
import { flightService } from "@/server/container";
import { ProviderError } from "@/server/providers/flight-provider";
import { addDays, todayIso } from "@/shared/date-utils";
import type { ApiErrorBody, FlightSearchResult } from "@/shared/types";
import { GET } from "./route";

/**
 * Route handlers take a standard Request and return a Response, so we can
 * call them directly: no server, no network, no mocking of fetch.
 */
function get(params: Record<string, string>) {
  return GET(new Request(`http://localhost/api/flights?${new URLSearchParams(params)}`));
}

const start = addDays(todayIso(), 30);
const valid = { origin: "SEA", destination: "JFK", departFrom: start, departTo: addDays(start, 6) };

afterEach(() => vi.restoreAllMocks());

describe("GET /api/flights", () => {
  it("returns offers and one daily-lowest entry per day", async () => {
    const response = await get(valid);
    expect(response.status).toBe(200);

    const body = (await response.json()) as FlightSearchResult;
    expect(body.query).toEqual(valid);
    expect(body.dailyLowest).toHaveLength(7);
    expect(body.offers.length).toBeGreaterThan(0);
    expect(body.dataSource.isSampleData).toBe(true);
  });

  it("returns 400 with field errors for invalid input", async () => {
    const response = await get({ ...valid, destination: "SEA", departFrom: "not-a-date" });
    expect(response.status).toBe(400);

    const body = (await response.json()) as ApiErrorBody;
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(body.error.fieldErrors ?? {})).toEqual(expect.arrayContaining(["destination", "departFrom"]));
  });

  it("returns 400 when parameters are missing", async () => {
    const response = await get({});
    expect(response.status).toBe(400);
  });

  it("returns 502 when the data source fails", async () => {
    vi.spyOn(flightService, "search").mockRejectedValue(new ProviderError("upstream timeout"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await get(valid);
    expect(response.status).toBe(502);
    expect(((await response.json()) as ApiErrorBody).error.code).toBe("PROVIDER_ERROR");
  });

  it("returns 500 for unexpected errors without leaking details", async () => {
    vi.spyOn(flightService, "search").mockRejectedValue(new Error("secret internal detail"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await get(valid);
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("secret");
  });
});

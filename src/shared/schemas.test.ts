import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { flightSearchQuerySchema, trackedRequestSchema } from "./schemas";

const valid = { origin: "SEA", destination: "JFK", departFrom: "2027-01-10", departTo: "2027-01-20" };

function fieldErrors(input: unknown) {
  const result = flightSearchQuerySchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("flightSearchQuerySchema", () => {
  // Fix "today" so the past/future rules give the same answer every day.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("accepts a valid search and normalizes airport codes", () => {
    const result = flightSearchQuerySchema.parse({ ...valid, origin: " sea ", destination: "jfk" });
    expect(result).toEqual(valid);
  });

  it("rejects the same origin and destination", () => {
    expect(fieldErrors({ ...valid, destination: "SEA" }).destination).toEqual(["Choose a different destination"]);
  });

  it("rejects unsupported airports and malformed codes", () => {
    expect(fieldErrors({ ...valid, origin: "XYZ" }).origin).toBeDefined();
    expect(fieldErrors({ ...valid, origin: "SEAT" }).origin).toBeDefined();
  });

  it("rejects dates that don't exist", () => {
    expect(fieldErrors({ ...valid, departFrom: "2027-02-30" }).departFrom).toBeDefined();
  });

  it("rejects an end date before the start date", () => {
    expect(fieldErrors({ ...valid, departTo: "2027-01-09" }).departTo).toBeDefined();
  });

  it("allows up to 31 days and rejects 32", () => {
    expect(fieldErrors({ ...valid, departTo: "2027-02-09" })).toEqual({});
    expect(fieldErrors({ ...valid, departTo: "2027-02-10" }).departTo).toEqual(["Search up to 31 days at a time"]);
  });

  it("allows yesterday (UTC) for users behind UTC, but not earlier", () => {
    expect(fieldErrors({ ...valid, departFrom: "2026-12-07", departTo: "2026-12-10" })).toEqual({});
    expect(fieldErrors({ ...valid, departFrom: "2026-12-06", departTo: "2026-12-10" }).departFrom).toBeDefined();
  });

  it("rejects dates more than 330 days ahead", () => {
    expect(fieldErrors({ ...valid, departFrom: "2027-11-01", departTo: "2027-11-05" }).departTo).toBeDefined();
  });
});

describe("trackedRequestSchema", () => {
  it("accepts routes whose dates are in the past (they're reported as expired)", () => {
    const result = trackedRequestSchema.safeParse({
      routes: [{ id: "a", ...valid, departFrom: "2020-01-01", departTo: "2020-01-05" }],
    });
    expect(result.success).toBe(true);
  });

  it("caps the number of routes per request", () => {
    const routes = Array.from({ length: 21 }, (_, i) => ({ id: String(i), ...valid }));
    expect(trackedRequestSchema.safeParse({ routes }).success).toBe(false);
  });
});

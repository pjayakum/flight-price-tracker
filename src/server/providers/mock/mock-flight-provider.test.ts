import { describe, expect, it } from "vitest";
import { MockFlightProvider } from "./mock-flight-provider";

const now = () => new Date("2026-12-08T12:00:00Z");
const query = { origin: "SEA", destination: "JFK", departFrom: "2027-02-01", departTo: "2027-02-07" };

describe("MockFlightProvider", () => {
  it("returns the same flights for the same search", async () => {
    const a = await new MockFlightProvider({ now }).searchFlights(query);
    const b = await new MockFlightProvider({ now }).searchFlights(query);
    expect(a).toEqual(b);
  });

  it("only returns flights on the requested route and dates", async () => {
    const offers = await new MockFlightProvider({ now }).searchFlights(query);
    expect(offers.length).toBeGreaterThan(0);
    for (const offer of offers) {
      expect(offer.origin).toBe("SEA");
      expect(offer.destination).toBe("JFK");
      expect(offer.departureDate >= query.departFrom && offer.departureDate <= query.departTo).toBe(true);
      expect(Number.isInteger(offer.price.amountMinor)).toBe(true);
      expect(offer.price.amountMinor).toBeGreaterThan(0);
      expect(offer.departureTime).toMatch(/^\d{2}:\d{2}$/);
    }
  });

  it("gives every offer a unique id", async () => {
    const offers = await new MockFlightProvider({ now }).searchFlights(query);
    expect(new Set(offers.map((o) => o.id)).size).toBe(offers.length);
  });

  it("charges more for the same flight close to departure", async () => {
    const farOut = await new MockFlightProvider({ now: () => new Date("2026-12-08T12:00:00Z") }).searchFlights(query);
    const lastMinute = await new MockFlightProvider({ now: () => new Date("2027-01-30T12:00:00Z") }).searchFlights(query);

    // Same flights (same ids), higher prices.
    expect(lastMinute.map((o) => o.id)).toEqual(farOut.map((o) => o.id));
    expect(lastMinute[0].price.amountMinor).toBeGreaterThan(farOut[0].price.amountMinor);
  });

  it("builds connections that match the stop count and go through a third airport", async () => {
    const offers = await new MockFlightProvider({ now }).searchFlights({ ...query, departTo: "2027-02-28" });
    const connecting = offers.filter((o) => o.stops > 0);
    expect(connecting.length).toBeGreaterThan(0);

    for (const offer of offers) {
      expect(offer.connections).toHaveLength(offer.stops);
      for (const c of offer.connections) {
        expect([offer.origin, offer.destination]).not.toContain(c.airport);
        expect(offer.durationMinutes).toBeGreaterThan(c.layoverMinutes);
      }
    }
  });

  it("charges more for longer routes", async () => {
    const provider = new MockFlightProvider({ now });
    const lowest = async (destination: string) =>
      Math.min(...(await provider.searchFlights({ ...query, destination })).map((o) => o.price.amountMinor));
    expect(await lowest("BOS")).toBeGreaterThan(await lowest("PDX"));
  });
});

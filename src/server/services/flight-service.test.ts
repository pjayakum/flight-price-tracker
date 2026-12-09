import { describe, expect, it } from "vitest";
import type { FlightOffer, FlightSearchQuery } from "@/shared/types";
import { ProviderError, type FlightDataProvider } from "../providers/flight-provider";
import { createFlightService } from "./flight-service";

/**
 * Because the service depends on the FlightDataProvider interface, the
 * tests can hand it a tiny fake with exactly the data each test needs.
 */
function offer(date: string, dollars: number, time = "09:00"): FlightOffer {
  return {
    id: `${date}-${dollars}-${time}`,
    origin: "SEA",
    destination: "LAX",
    departureDate: date,
    departureTime: time,
    arrivalTime: "11:30",
    arrivalDayOffset: 0,
    carrier: { code: "X1", name: "Cascade Air" },
    flightNumber: "X1 100",
    stops: 0,
    connections: [],
    durationMinutes: 150,
    price: { amountMinor: dollars * 100, currency: "USD" },
  };
}

function fakeProvider(search: (q: FlightSearchQuery) => FlightOffer[]): FlightDataProvider {
  return {
    dataSource: { name: "Fake", isSampleData: true },
    searchFlights: async (q) => search(q),
  };
}

const now = () => new Date("2027-01-10T12:00:00Z");
const query = { origin: "SEA", destination: "LAX", departFrom: "2027-01-12", departTo: "2027-01-14" };

describe("flightService.search", () => {
  it("sorts offers cheapest first, then by departure", async () => {
    const service = createFlightService(
      fakeProvider(() => [offer("2027-01-13", 200), offer("2027-01-12", 150, "18:00"), offer("2027-01-12", 150, "07:00")]),
      now,
    );
    const { offers } = await service.search(query);
    expect(offers.map((o) => o.id)).toEqual(["2027-01-12-150-07:00", "2027-01-12-150-18:00", "2027-01-13-200-09:00"]);
  });

  it("returns one daily-lowest entry per day, including days with no flights", async () => {
    const service = createFlightService(
      fakeProvider(() => [offer("2027-01-12", 180), offer("2027-01-12", 120), offer("2027-01-14", 90)]),
      now,
    );
    const { dailyLowest } = await service.search(query);
    expect(dailyLowest).toEqual([
      { date: "2027-01-12", lowest: { amountMinor: 12000, currency: "USD" }, offerCount: 2 },
      { date: "2027-01-13", lowest: null, offerCount: 0 },
      { date: "2027-01-14", lowest: { amountMinor: 9000, currency: "USD" }, offerCount: 1 },
    ]);
  });

  it("adds a connection-risk assessment to every offer", async () => {
    const tight = { ...offer("2027-01-12", 150), stops: 1, connections: [{ airport: "PHX", layoverMinutes: 35, overnight: false }] };
    const service = createFlightService(fakeProvider(() => [offer("2027-01-12", 100), tight]), now);
    const { offers } = await service.search(query);
    expect(offers.map((o) => o.connectionRisk.level)).toEqual(["none", "high"]);
  });

  it("passes the provider's data source through to the UI", async () => {
    const result = await createFlightService(fakeProvider(() => []), now).search(query);
    expect(result.dataSource).toEqual({ name: "Fake", isSampleData: true });
  });
});

describe("flightService.summarizeTracked", () => {
  it("returns the lowest fare and its date", async () => {
    const service = createFlightService(fakeProvider(() => [offer("2027-01-13", 200), offer("2027-01-14", 99)]), now);
    const { summaries } = await service.summarizeTracked([{ id: "a", ...query }]);
    expect(summaries).toEqual([
      { id: "a", status: "ok", lowest: { amountMinor: 9900, currency: "USD" }, cheapestDate: "2027-01-14" },
    ]);
  });

  it("marks routes whose dates have all passed as expired, without calling the provider", async () => {
    let calls = 0;
    const service = createFlightService(fakeProvider(() => (calls++, [])), now);
    const { summaries } = await service.summarizeTracked([
      { id: "old", ...query, departFrom: "2027-01-01", departTo: "2027-01-05" },
    ]);
    expect(summaries).toEqual([{ id: "old", status: "expired" }]);
    expect(calls).toBe(0);
  });

  it("only searches the dates that haven't passed yet", async () => {
    const seen: FlightSearchQuery[] = [];
    const service = createFlightService(fakeProvider((q) => (seen.push(q), [])), now);
    await service.summarizeTracked([{ id: "a", ...query, departFrom: "2027-01-05", departTo: "2027-01-20" }]);
    expect(seen[0].departFrom).toBe("2027-01-10");
  });

  it("reports a failure on one route without failing the others", async () => {
    const service = createFlightService(
      fakeProvider((q) => {
        if (q.destination === "JFK") throw new ProviderError("down");
        return [offer("2027-01-12", 100)];
      }),
      now,
    );
    const { summaries } = await service.summarizeTracked([
      { id: "ok", ...query },
      { id: "bad", ...query, destination: "JFK" },
    ]);
    expect(summaries.map((s) => s.status)).toEqual(["ok", "error"]);
  });
});

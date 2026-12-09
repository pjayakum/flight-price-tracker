import { describe, expect, it } from "vitest";
import type { Connection, FlightOffer } from "@/shared/types";
import { assessConnectionRisk } from "./connection-risk";

/** A one-stop offer with the given connection, departing on `date`. */
function offerVia(connection: Partial<Connection> & { airport: string }, date = "2027-06-15"): FlightOffer {
  return {
    id: "test",
    origin: "SEA",
    destination: "BOS",
    departureDate: date,
    departureTime: "08:00",
    arrivalTime: "18:00",
    arrivalDayOffset: 0,
    carrier: { code: "X1", name: "Cascade Air" },
    flightNumber: "X1 100",
    stops: 1,
    connections: [{ layoverMinutes: 90, overnight: false, ...connection }],
    durationMinutes: 420,
    price: { amountMinor: 25000, currency: "USD" },
  };
}

const codes = (offer: FlightOffer) => assessConnectionRisk(offer).reasons.map((r) => r.code);

describe("assessConnectionRisk", () => {
  it("has no risk for a nonstop flight", () => {
    const nonstop = { ...offerVia({ airport: "DEN" }), stops: 0, connections: [] };
    expect(assessConnectionRisk(nonstop)).toEqual({ level: "none", reasons: [] });
  });

  it("has no risk for a comfortable summer connection", () => {
    expect(assessConnectionRisk(offerVia({ airport: "DEN", layoverMinutes: 90 })).level).toBe("none");
  });

  it("flags a connection under 45 minutes as high risk", () => {
    const risk = assessConnectionRisk(offerVia({ airport: "PHX", layoverMinutes: 40 }));
    expect(risk.level).toBe("high");
    expect(risk.reasons[0].message).toBe("Tight connection: only 40 min to change planes in PHX");
  });

  it("flags 45–59 minutes only at a large hub", () => {
    expect(codes(offerVia({ airport: "ORD", layoverMinutes: 50 }))).toEqual(["SHORT_AT_BIG_HUB"]);
    expect(codes(offerVia({ airport: "PHX", layoverMinutes: 50 }))).toEqual([]);
  });

  it("treats exactly 45 and 60 minutes as the boundaries", () => {
    expect(codes(offerVia({ airport: "PHX", layoverMinutes: 45 }))).toEqual([]);
    expect(codes(offerVia({ airport: "ORD", layoverMinutes: 60 }))).toEqual([]);
  });

  it("flags overnight and long layovers as medium, but not both", () => {
    expect(codes(offerVia({ airport: "PHX", layoverMinutes: 420, overnight: true }))).toEqual(["OVERNIGHT"]);
    expect(codes(offerVia({ airport: "PHX", layoverMinutes: 400 }))).toEqual(["LONG_LAYOVER"]);
  });

  it("adds a low-level winter note for snowy hubs in December to February only", () => {
    expect(codes(offerVia({ airport: "DEN" }, "2027-01-15"))).toEqual(["WINTER_WEATHER"]);
    expect(assessConnectionRisk(offerVia({ airport: "DEN" }, "2027-01-15")).level).toBe("low");
    expect(codes(offerVia({ airport: "DEN" }, "2027-04-15"))).toEqual([]);
    expect(codes(offerVia({ airport: "PHX" }, "2027-01-15"))).toEqual([]);
  });

  it("uses the most serious reason as the overall level", () => {
    const risk = assessConnectionRisk(offerVia({ airport: "ORD", layoverMinutes: 35 }, "2027-01-15"));
    expect(risk.reasons.map((r) => r.code)).toEqual(["TIGHT_CONNECTION", "WINTER_WEATHER"]);
    expect(risk.level).toBe("high");
  });
});

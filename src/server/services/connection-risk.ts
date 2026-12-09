import "server-only";
import { findAirport } from "@/shared/airports";
import type { ConnectionRisk, FlightOffer, RiskLevel } from "@/shared/types";

/**
 * Flags connections that are likely to go wrong.
 *
 * These are SIMPLIFIED rules for a portfolio project, not real minimum
 * connection times. Airlines publish official minimum connection times for
 * each airport, and a real version would use those instead of the fixed
 * numbers below.
 */

/** Below this, most travelers would struggle to make the next flight. */
export const TIGHT_CONNECTION_MINUTES = 45;
/** Big airports need longer: terminal changes, trains between concourses. */
export const BIG_HUB_MINIMUM_MINUTES = 60;
/** From here on, a layover is long enough to be a real cost to the traveler. */
export const LONG_LAYOVER_MINUTES = 6 * 60;
/** December, January, February. */
const WINTER_MONTHS = new Set([12, 1, 2]);

const SEVERITY: Record<RiskLevel, number> = { none: 0, low: 1, medium: 2, high: 3 };

export function assessConnectionRisk(offer: FlightOffer): ConnectionRisk {
  const reasons: ConnectionRisk["reasons"] = [];
  const month = Number(offer.departureDate.slice(5, 7));

  for (const { airport: code, layoverMinutes, overnight } of offer.connections) {
    const airport = findAirport(code);

    // Timing: only the most serious timing problem is reported per connection.
    if (layoverMinutes < TIGHT_CONNECTION_MINUTES) {
      reasons.push({
        code: "TIGHT_CONNECTION",
        level: "high",
        message: `Tight connection: only ${layoverMinutes} min to change planes in ${code}`,
      });
    } else if (layoverMinutes < BIG_HUB_MINIMUM_MINUTES && airport?.isLargeHub) {
      reasons.push({
        code: "SHORT_AT_BIG_HUB",
        level: "medium",
        message: `Short layover for a big airport: ${layoverMinutes} min in ${code}`,
      });
    }

    if (overnight) {
      reasons.push({ code: "OVERNIGHT", level: "medium", message: `Overnight connection in ${code}` });
    } else if (layoverMinutes >= LONG_LAYOVER_MINUTES) {
      const hours = Math.floor(layoverMinutes / 60);
      reasons.push({ code: "LONG_LAYOVER", level: "medium", message: `Long layover: ${hours}h+ in ${code}` });
    }

    if (airport?.hasWinterWeather && WINTER_MONTHS.has(month)) {
      reasons.push({
        code: "WINTER_WEATHER",
        level: "low",
        message: "winter delays are common",
      });
    }
  }

  const level = reasons.reduce<RiskLevel>(
    (highest, reason) => (SEVERITY[reason.level] > SEVERITY[highest] ? reason.level : highest),
    "none",
  );
  return { level, reasons };
}

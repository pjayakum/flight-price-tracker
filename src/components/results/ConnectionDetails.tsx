import { formatDuration } from "@/lib/format";
import type { RatedFlightOffer, RiskLevel } from "@/shared/types";

/** Each level has an icon and a word, so the meaning never depends on color alone. */
const LEVEL_STYLE: Record<Exclude<RiskLevel, "none">, { icon: string; className: string }> = {
  high: { icon: "⚠", className: "text-red-800" },
  medium: { icon: "⚠", className: "text-amber-800" },
  low: { icon: "ℹ", className: "text-slate-600" },
};

/**
 * "Connects in DEN · 1h 10m" plus any warnings for that connection.
 * Spans the full row width on larger screens (sm:col-span-3).
 */
export function ConnectionDetails({ offer }: { offer: RatedFlightOffer }) {
  if (offer.connections.length === 0) return null;

  // Low-level notes (winter weather) are background info: shown inline and
  // muted, so real warnings stand out instead of every row looking alarming.
  const notes = offer.connectionRisk.reasons.filter((r) => r.level === "low");
  const warnings = offer.connectionRisk.reasons.filter((r) => r.level !== "low");

  return (
    <div className="text-xs sm:col-span-3">
      <p className="text-slate-600">
        {offer.connections
          .map((c) => `Connects in ${c.airport} · ${formatDuration(c.layoverMinutes)}${c.overnight ? " overnight" : ""}`)
          .join(", ")}
        {notes.map((note, i) => (
          <span key={`${note.code}-${i}`} className="text-slate-500">
            {" · "}
            <span aria-hidden>{LEVEL_STYLE.low.icon}</span> {note.message}
          </span>
        ))}
      </p>
      {warnings.length > 0 && (
        <ul className="mt-0.5 space-y-0.5">
          {warnings.map((reason, i) => {
            const style = LEVEL_STYLE[reason.level];
            return (
              // The same code can appear once per connection, so the index keeps keys unique.
              <li key={`${reason.code}-${i}`} className={`font-medium ${style.className}`}>
                <span aria-hidden>{style.icon}</span> {reason.message}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

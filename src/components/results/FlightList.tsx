"use client";

import { useState } from "react";
import { formatClock, formatDate, formatDuration, formatMoney, formatStops } from "@/lib/format";
import type { DailyLowestFare, IsoDate, RatedFlightOffer } from "@/shared/types";
import { ConnectionDetails } from "./ConnectionDetails";

type SortKey = "price" | "departure" | "duration";

const SORTERS: Record<SortKey, (a: RatedFlightOffer, b: RatedFlightOffer) => number> = {
  price: (a, b) => a.price.amountMinor - b.price.amountMinor,
  departure: (a, b) =>
    a.departureDate.localeCompare(b.departureDate) || a.departureTime.localeCompare(b.departureTime),
  duration: (a, b) => a.durationMinutes - b.durationMinutes,
};

interface Props {
  offers: RatedFlightOffer[];
  dailyLowest: DailyLowestFare[];
  selectedDate: IsoDate | null;
  onSelectDate: (date: IsoDate | null) => void;
}

/** How many to show before "Show more", so a 31-day search isn't 150 cards at once. */
const PAGE_SIZE = 20;

export function FlightList({ offers, dailyLowest, selectedDate, onSelectDate }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("price");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [hideRisky, setHideRisky] = useState(false);

  // Derived during render, not stored in state: filtering and sorting
  // ~150 items is cheap, and there's no second copy to keep in sync.
  const visible = offers
    .filter((o) => selectedDate === null || o.departureDate === selectedDate)
    .filter((o) => !hideRisky || !isRisky(o))
    .sort(SORTERS[sortKey]);
  const shown = visible.slice(0, visibleCount);

  return (
    <section aria-labelledby="flights-heading" className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 p-4">
        <h2 id="flights-heading" className="font-semibold text-slate-900">
          {visible.length} {visible.length === 1 ? "flight" : "flights"}
          {selectedDate && <span className="font-normal text-slate-600"> on {formatDate(selectedDate)}</span>}
        </h2>
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-slate-600">Date</span>
            <select
              value={selectedDate ?? ""}
              onChange={(e) => {
                onSelectDate(e.target.value || null);
                setVisibleCount(PAGE_SIZE);
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            >
              <option value="">All dates</option>
              {dailyLowest.map((d) => (
                <option key={d.date} value={d.date}>
                  {formatDate(d.date)}
                  {d.lowest ? ` · from ${formatMoney(d.lowest)}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-600">Sort by</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            >
              <option value="price">Lowest price</option>
              <option value="departure">Departure time</option>
              <option value="duration">Shortest duration</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-1.5">
            <input
              type="checkbox"
              checked={hideRisky}
              onChange={(e) => setHideRisky(e.target.checked)}
              className="size-4 accent-blue-700"
            />
            <span className="text-slate-700">Hide risky connections</span>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="p-6 text-center text-sm text-slate-600">
          {hideRisky ? "No flights without risky connections match." : "No flights on this date."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {shown.map((offer) => (
            <FlightRow key={offer.id} offer={offer} />
          ))}
        </ul>
      )}

      {visible.length > shown.length && (
        <div className="border-t border-slate-200 p-3 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="text-sm font-medium text-blue-700 hover:text-blue-900"
          >
            Show {Math.min(PAGE_SIZE, visible.length - shown.length)} more
          </button>
        </div>
      )}

      <p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
        Connection warnings use simplified rules (for example, under 45 minutes is &ldquo;tight&rdquo;), not
        airlines&apos; official minimum connection times.
      </p>
    </section>
  );
}

/** Medium and high are "risky"; low (winter weather) is informational only. */
function isRisky(offer: RatedFlightOffer): boolean {
  return offer.connectionRisk.level === "medium" || offer.connectionRisk.level === "high";
}

function FlightRow({ offer }: { offer: RatedFlightOffer }) {
  return (
    // Mobile: details stack on the left, price on the right. sm+: details become columns.
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="grid flex-1 gap-1 sm:grid-cols-[7rem_1fr_9rem] sm:items-center sm:gap-4">
        <p className="text-sm text-slate-600">{formatDate(offer.departureDate)}</p>
        <p className="font-medium text-slate-900">
          {formatClock(offer.departureTime)} – {formatClock(offer.arrivalTime)}
          {offer.arrivalDayOffset > 0 && (
            <sup className="ml-0.5 text-xs text-slate-500" title="Arrives the next day">
              +{offer.arrivalDayOffset}
            </sup>
          )}
          <span className="block text-sm font-normal text-slate-600">
            {offer.carrier.name} · {offer.flightNumber}
          </span>
        </p>
        <p className="text-sm text-slate-600">
          {formatDuration(offer.durationMinutes)} · {formatStops(offer.stops)}
        </p>
        <ConnectionDetails offer={offer} />
      </div>
      <p className="text-right text-lg font-semibold text-slate-900">{formatMoney(offer.price)}</p>
    </li>
  );
}

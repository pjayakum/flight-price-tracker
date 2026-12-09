"use client";

import Link from "next/link";
import { useState } from "react";
import { useTrackedRoutes } from "@/hooks/useTrackedRoutes";
import { formatDate } from "@/lib/format";
import type { FlightSearchResult, IsoDate } from "@/shared/types";
import { SampleDataBadge } from "../ui/feedback";
import { FlightList } from "./FlightList";
import { PriceChart } from "./PriceChart";

/**
 * Owns the one piece of state the chart and the list share: the selected
 * date. Clicking a bar or picking from the dropdown both set it, so the
 * two can never disagree.
 */
export function SearchResults({ result }: { result: FlightSearchResult }) {
  const [selectedDate, setSelectedDate] = useState<IsoDate | null>(null);
  const { query } = result;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {query.origin} → {query.destination}
          </h2>
          <p className="text-sm text-slate-600">
            {formatDate(query.departFrom)} – {formatDate(query.departTo)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {result.dataSource.isSampleData && <SampleDataBadge />}
          <TrackButton result={result} />
        </div>
      </div>

      <PriceChart dailyLowest={result.dailyLowest} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      <FlightList
        offers={result.offers}
        dailyLowest={result.dailyLowest}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />
    </div>
  );
}

function TrackButton({ result }: { result: FlightSearchResult }) {
  const { isReady, isFull, findRoute, addRoute, removeRoute } = useTrackedRoutes();
  const tracked = findRoute(result.query);

  if (!isReady) return null;

  if (tracked) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Link href="/tracked" className="font-medium text-green-800 hover:underline">
          ✓ Tracking
        </Link>
        <button
          type="button"
          onClick={() => removeRoute(tracked.id)}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
        >
          Stop tracking
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={isFull}
      title={isFull ? "You can track up to 20 routes. Remove one first." : undefined}
      // offers are sorted cheapest first, so [0] is today's lowest fare.
      onClick={() => addRoute(result.query, result.offers[0]?.price ?? null)}
      className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
    >
      ☆ Track this route
    </button>
  );
}

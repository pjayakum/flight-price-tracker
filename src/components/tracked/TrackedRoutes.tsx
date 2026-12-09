"use client";

import Link from "next/link";
import { useApiRequest } from "@/hooks/useApiRequest";
import { useTrackedRoutes } from "@/hooks/useTrackedRoutes";
import { fetchTrackedSummaries } from "@/lib/api-client";
import { formatDate, formatMoney, formatSavedAt } from "@/lib/format";
import { toSearchParams } from "@/lib/search-params";
import type { TrackedRoute, TrackedRouteSummary } from "@/shared/types";
import { EmptyState, ErrorState, SampleDataBadge, Skeleton } from "../ui/feedback";

export function TrackedRoutes() {
  const { routes, isReady, removeRoute } = useTrackedRoutes();

  // Re-fetch whenever the set of routes changes. Only send what the API needs.
  const key = routes.length ? routes.map((r) => r.id).join(",") : null;
  const request = useApiRequest(key, (signal) =>
    fetchTrackedSummaries(
      routes.map(({ id, origin, destination, departFrom, departTo }) => ({ id, origin, destination, departFrom, departTo })),
      signal,
    ),
  );

  if (!isReady) {
    return (
      <div className="space-y-3">
        <span className="sr-only">Loading your tracked routes…</span>
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <EmptyState title="You're not tracking any routes yet">
        Run a{" "}
        <Link href="/" className="font-medium text-blue-700 hover:underline">
          search
        </Link>{" "}
        and choose &ldquo;Track this route&rdquo; to watch its lowest fare here.
      </EmptyState>
    );
  }

  const summaries = new Map(
    request.status === "success" ? request.data.summaries.map((s) => [s.id, s]) : [],
  );

  return (
    <div className="space-y-4" aria-busy={request.status === "loading"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Saved in this browser only. {routes.length} of 20 routes.
        </p>
        {request.status === "success" && request.data.dataSource.isSampleData && <SampleDataBadge />}
      </div>

      {request.status === "error" && (
        <ErrorState title="Couldn't refresh prices" message={request.error.message} onRetry={request.retry} />
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {routes.map((route) => (
          <TrackedRouteCard
            key={route.id}
            route={route}
            summary={summaries.get(route.id)}
            isLoading={request.status === "loading"}
            onRemove={() => removeRoute(route.id)}
          />
        ))}
      </ul>
    </div>
  );
}

function TrackedRouteCard({
  route,
  summary,
  isLoading,
  onRemove,
}: {
  route: TrackedRoute;
  summary?: TrackedRouteSummary;
  isLoading: boolean;
  onRemove: () => void;
}) {
  return (
    <li className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {route.origin} → {route.destination}
          </h2>
          <p className="text-sm text-slate-600">
            {formatDate(route.departFrom)} – {formatDate(route.departTo)}
          </p>
        </div>
        <div className="text-right">{isLoading ? <Skeleton className="h-12 w-24" /> : <CurrentPrice route={route} summary={summary} />}</div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
        <span className="text-slate-500">
          Saved {formatSavedAt(route.createdAt)}
          {route.priceWhenSaved && ` at ${formatMoney(route.priceWhenSaved)}`}
        </span>
        <div className="flex gap-3">
          <Link href={`/?${toSearchParams(route)}`} className="font-medium text-blue-700 hover:underline">
            View flights
          </Link>
          <button type="button" onClick={onRemove} className="font-medium text-slate-600 hover:text-red-700">
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

function CurrentPrice({ route, summary }: { route: TrackedRoute; summary?: TrackedRouteSummary }) {
  if (!summary) return null;
  if (summary.status === "expired") return <p className="text-sm text-slate-500">These dates have passed</p>;
  if (summary.status === "error") return <p className="text-sm text-red-700">{summary.message}</p>;
  if (!summary.lowest) return <p className="text-sm text-slate-500">No flights found</p>;

  const delta = route.priceWhenSaved ? summary.lowest.amountMinor - route.priceWhenSaved.amountMinor : 0;

  return (
    <>
      <p className="text-xs text-slate-500">Lowest now</p>
      <p className="text-2xl font-semibold text-slate-900">{formatMoney(summary.lowest)}</p>
      {summary.cheapestDate && <p className="text-xs text-slate-500">on {formatDate(summary.cheapestDate)}</p>}
      {/* The arrow and the word carry the meaning too, not just the color. */}
      {delta !== 0 && (
        <p className={`text-sm font-medium ${delta < 0 ? "text-green-700" : "text-red-700"}`}>
          {delta < 0 ? "↓" : "↑"} {formatMoney({ amountMinor: Math.abs(delta), currency: "USD" })}{" "}
          {delta < 0 ? "lower" : "higher"}
        </p>
      )}
    </>
  );
}

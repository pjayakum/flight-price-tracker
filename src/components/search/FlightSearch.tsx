"use client";

import { useRouter } from "next/navigation";
import { useApiRequest } from "@/hooks/useApiRequest";
import { searchFlights } from "@/lib/api-client";
import { toSearchParams } from "@/lib/search-params";
import type { FlightSearchQuery, IsoDate } from "@/shared/types";
import { SearchResults } from "../results/SearchResults";
import { EmptyState, ErrorState, Skeleton } from "../ui/feedback";
import { SearchForm } from "./SearchForm";

interface Props {
  /** The search in the URL, if there is a valid one. */
  query: FlightSearchQuery | null;
  defaults: FlightSearchQuery;
  today: IsoDate;
}

/**
 * The URL is the source of truth for the current search. Submitting the
 * form changes the URL; the page re-renders with the new query; this
 * component fetches it. That makes results shareable and bookmarkable,
 * and the back button works.
 */
export function FlightSearch({ query, defaults, today }: Props) {
  const router = useRouter();
  const queryKey = query ? toSearchParams(query) : null;
  const search = useApiRequest(queryKey, (signal) => searchFlights(query!, signal));

  return (
    <div className="space-y-6">
      {/* key resets the form when the URL changes (e.g. back button). */}
      <SearchForm
        key={queryKey ?? "empty"}
        initialValues={query ?? defaults}
        today={today}
        isSearching={search.status === "loading"}
        onSearch={(q) => router.push(`/?${toSearchParams(q)}`, { scroll: false })}
      />

      <div aria-live="polite" aria-busy={search.status === "loading"}>
        {search.status === "idle" && (
          <EmptyState title="Where are you headed?">
            Pick a route and a date range (up to 31 days) to compare the lowest fare for each day.
          </EmptyState>
        )}

        {search.status === "loading" && <ResultsSkeleton />}

        {search.status === "error" && (
          <ErrorState
            title={search.error.code === "VALIDATION_ERROR" ? "Check your search" : "Couldn't load flights"}
            message={search.error.message}
            // Retrying won't fix invalid input, so only offer it for other errors.
            onRetry={search.error.code === "VALIDATION_ERROR" ? undefined : search.retry}
          />
        )}

        {/* key: a new search starts with no date selected. */}
        {search.status === "success" && <SearchResults key={queryKey} result={search.data} />}
      </div>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-4">
      <span className="sr-only">Loading flights…</span>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}

import type {
  ApiErrorBody,
  ApiErrorCode,
  FlightSearchQuery,
  FlightSearchResult,
  TrackedRouteInput,
  TrackedSummaryResponse,
} from "@/shared/types";

/**
 * The browser's only way to get data. It calls our own /api routes
 * (the BFF) and never a flight data source directly.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: ApiErrorCode | "NETWORK_ERROR",
    readonly status: number,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    // Cancelled on purpose (a newer search replaced this one): let it through.
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Can't reach the server. Check your connection and try again.", "NETWORK_ERROR", 0);
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      body?.error.message ?? `Request failed (${response.status})`,
      body?.error.code ?? "INTERNAL_ERROR",
      response.status,
      body?.error.fieldErrors,
    );
  }
  return (await response.json()) as T;
}

export function searchFlights(query: FlightSearchQuery, signal?: AbortSignal): Promise<FlightSearchResult> {
  const params = new URLSearchParams({ ...query });
  return request<FlightSearchResult>(`/api/flights?${params}`, { signal });
}

export function fetchTrackedSummaries(routes: TrackedRouteInput[], signal?: AbortSignal): Promise<TrackedSummaryResponse> {
  return request<TrackedSummaryResponse>("/api/tracked", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ routes }),
    signal,
  });
}

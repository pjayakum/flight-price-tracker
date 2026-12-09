"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { ApiError } from "@/lib/api-client";

/**
 * A discriminated union: each status carries exactly the data that makes
 * sense for it, so TypeScript won't let a component read `data` while
 * loading or forget the error case.
 */
export type RequestState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: ApiError };

/**
 * Runs `load` whenever `key` changes (null = don't run).
 *
 * - Cancels the previous request when a new one starts (AbortController),
 *   so a slow old response can't overwrite a newer one.
 * - "Loading" isn't stored; it's worked out from whether the stored result
 *   belongs to the current key. That avoids setting state synchronously
 *   inside the effect.
 */
export function useApiRequest<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
): RequestState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<
    { requestKey: string; data: T } | { requestKey: string; error: ApiError } | null
  >(null);

  const requestKey = key === null ? null : `${key}#${attempt}`;

  // useEffectEvent always sees the latest `load` without making the effect
  // re-run every time the parent re-renders with a new function.
  const runLoad = useEffectEvent((signal: AbortSignal) => load(signal));

  useEffect(() => {
    if (requestKey === null) return;
    const controller = new AbortController();

    runLoad(controller.signal).then(
      (data) => setResult({ requestKey, data }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ requestKey, error: toApiError(error) });
      },
    );
    return () => controller.abort();
  }, [requestKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (requestKey === null) return { status: "idle", retry };
  if (result?.requestKey !== requestKey) return { status: "loading", retry };
  if ("error" in result) return { status: "error", error: result.error, retry };
  return { status: "success", data: result.data, retry };
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError("Something unexpected went wrong.", "INTERNAL_ERROR", 0);
}

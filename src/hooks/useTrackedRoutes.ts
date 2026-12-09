"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MAX_TRACKED_ROUTES, storedTrackedRoutesSchema } from "@/shared/schemas";
import type { FlightSearchQuery, Money, TrackedRoute } from "@/shared/types";

/**
 * Saved routes in localStorage.
 *
 * localStorage is a store that lives outside React, which is exactly what
 * useSyncExternalStore is for. It also handles server rendering correctly:
 * the server (no localStorage) renders an empty list, then the browser
 * fills it in after hydration, with no hydration-mismatch warning.
 */

/** Versioned key: if the stored shape changes, bump it instead of breaking old data. */
const STORAGE_KEY = "flight-price-tracker:tracked-routes:v1";
/** The browser's "storage" event only fires in *other* tabs, so we also send our own. */
const CHANGE_EVENT = "tracked-routes-change";
const EMPTY: TrackedRoute[] = [];

// useSyncExternalStore needs getSnapshot to return the *same* array when
// nothing changed, or React re-renders forever. So we cache by raw string.
let cachedRaw: string | null = null;
let cachedRoutes: TrackedRoute[] = EMPTY;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // Storage can be blocked (privacy settings); act as empty.
  }
}

function getSnapshot(): TrackedRoute[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedRoutes = parse(raw);
  }
  return cachedRoutes;
}

/** Anything invalid (old format, edited by hand) is dropped instead of crashing the page. */
function parse(raw: string | null): TrackedRoute[] {
  if (!raw) return EMPTY;
  try {
    const result = storedTrackedRoutesSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function write(routes: TrackedRoute[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
  } catch {
    // Quota exceeded or storage blocked; the list simply doesn't change.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const getServerSnapshot = () => EMPTY;
const noopSubscribe = () => () => {};

export function isSameRoute(a: FlightSearchQuery, b: FlightSearchQuery): boolean {
  return (
    a.origin === b.origin &&
    a.destination === b.destination &&
    a.departFrom === b.departFrom &&
    a.departTo === b.departTo
  );
}

export function useTrackedRoutes() {
  const routes = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // false during server render and hydration, true once we can read localStorage.
  // Lets pages show a loading state instead of flashing "nothing saved".
  const isReady = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const addRoute = useCallback((query: FlightSearchQuery, priceWhenSaved: Money | null): boolean => {
    const current = getSnapshot();
    if (current.some((r) => isSameRoute(r, query))) return true;
    if (current.length >= MAX_TRACKED_ROUTES) return false;
    write([
      ...current,
      { ...query, id: crypto.randomUUID(), createdAt: new Date().toISOString(), priceWhenSaved },
    ]);
    return true;
  }, []);

  const removeRoute = useCallback((id: string) => {
    write(getSnapshot().filter((r) => r.id !== id));
  }, []);

  const findRoute = useCallback(
    (query: FlightSearchQuery) => routes.find((r) => isSameRoute(r, query)),
    [routes],
  );

  return { routes, isReady, isFull: routes.length >= MAX_TRACKED_ROUTES, addRoute, removeRoute, findRoute };
}

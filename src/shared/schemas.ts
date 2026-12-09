import { z } from "zod";
import { isSupportedAirport } from "./airports";
import { addDays, daysBetween, todayIso } from "./date-utils";

/**
 * Validation rules, written once and used in three places:
 * the search form, the API route handlers, and when reading localStorage.
 * Because they're shared, the form and the API can't disagree.
 */

/** Longest date range one search can cover. Keeps responses and charts small. */
export const MAX_RANGE_DAYS = 31;

/** Airlines usually publish schedules about 330 days out. */
export const MAX_DAYS_AHEAD = 330;

const airportCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a 3-letter airport code")
  .refine(isSupportedAirport, "This airport isn't supported yet");

const routeShape = z.object({
  origin: airportCode,
  destination: airportCode,
  departFrom: z.iso.date("Use a valid date"),
  departTo: z.iso.date("Use a valid date"),
});

type RouteShape = z.infer<typeof routeShape>;

/** Rules that always apply to a route, whenever it was created. */
function checkRoute(route: RouteShape, ctx: z.RefinementCtx) {
  if (route.origin === route.destination) {
    ctx.addIssue({ code: "custom", path: ["destination"], message: "Choose a different destination" });
  }
  const span = daysBetween(route.departFrom, route.departTo);
  if (span < 0) {
    ctx.addIssue({ code: "custom", path: ["departTo"], message: "End date must be on or after the start date" });
  } else if (span >= MAX_RANGE_DAYS) {
    ctx.addIssue({ code: "custom", path: ["departTo"], message: `Search up to ${MAX_RANGE_DAYS} days at a time` });
  }
}

/**
 * A new search. On top of the route rules, the dates must be bookable now.
 *
 * "Today" is the server's UTC date, and we allow one day before it.
 * A user in Hawaii at 8pm on Dec 8 is already in Dec 9 UTC, so without
 * that day of slack we'd reject their "today" as being in the past.
 */
export const flightSearchQuerySchema = routeShape.superRefine((route, ctx) => {
  checkRoute(route, ctx);
  const today = todayIso();
  if (route.departFrom < addDays(today, -1)) {
    ctx.addIssue({ code: "custom", path: ["departFrom"], message: "Start date can't be in the past" });
  }
  if (route.departTo > addDays(today, MAX_DAYS_AHEAD)) {
    ctx.addIssue({ code: "custom", path: ["departTo"], message: `Flights are only listed ${MAX_DAYS_AHEAD} days ahead` });
  }
});

/**
 * A saved route sent to POST /api/tracked. No "not in the past" rule:
 * a route saved last month can have expired, and the API reports that
 * as a status instead of rejecting the whole request.
 */
export const trackedRouteInputSchema = routeShape
  .extend({ id: z.string().min(1).max(100) })
  .superRefine(checkRoute);

/** Capped so one request can't ask for unlimited searches. */
export const MAX_TRACKED_ROUTES = 20;

export const trackedRequestSchema = z.object({
  routes: z.array(trackedRouteInputSchema).max(MAX_TRACKED_ROUTES),
});

const moneySchema = z.object({
  amountMinor: z.number().int().nonnegative(),
  currency: z.literal("USD"),
});

/**
 * What we store in localStorage. We validate on read because that data
 * can be stale (an older version of the app) or edited by hand in devtools.
 */
export const storedTrackedRoutesSchema = z.array(
  trackedRouteInputSchema.and(
    z.object({ createdAt: z.string(), priceWhenSaved: moneySchema.nullable() }),
  ),
);

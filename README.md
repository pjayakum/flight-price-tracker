# Flight Price Tracker

Search a route across a date range, see the lowest fare for each day as a chart and a list, and track the routes you're watching.

**Live demo: [flight-price-tracker-rust.vercel.app](https://flight-price-tracker-rust.vercel.app)**

> **About this project.** This is a portfolio project I started in **December 2026**. It is not a production app and has no real users.
> **All prices are generated sample data, not real fares.** The airlines are made up too. The data comes from a mock provider behind an interface, so a real flight API can be plugged in later (see [Swapping in a real flight API](#swapping-in-a-real-flight-api)).

![Search results: a bar chart of the lowest fare per day, above a sortable list of flights with connection warnings](docs/screenshots/search-results.png)

| Tracked routes | Mobile |
| --- | --- |
| ![Tracked routes with current lowest fare and change since saving](docs/screenshots/tracked-routes.png) | <img src="docs/screenshots/mobile.png" alt="Search results on a phone-sized screen" width="260"> |

<sub>In the tracked-routes screenshot, the "saved at" prices were edited in localStorage to show the price-change indicator. Sample prices only move day to day, so a brand-new route always shows no change.</sub>

## Features

- **Search by route and date range** (up to 31 days), with validation that matches on the form and the API.
- **Lowest fare per day as a bar chart.** The cheapest day is highlighted and named. Click a bar to filter the list to that day, or open the chart as a table.
- **Flight list** you can sort by price, departure time or duration.
- **Connection risk warnings.** Connecting flights show where they connect and how long the layover is, with warnings for tight connections, short layovers at big airports, overnight or very long layovers, and a note about winter weather at snowy hubs. A **Hide risky connections** filter removes the risky ones.
- **Track routes.** Saved in `localStorage`. The tracked page shows the current lowest fare and how it changed since you saved it.
- **Shareable searches.** The search lives in the URL, so results can be bookmarked and the back button works.
- **Loading, empty and error states** throughout, including retry for server errors and per-route errors on the tracked page.

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4 |
| Validation | Zod 4, with schemas shared by browser and server |
| Charts | Recharts 3 |
| Tests | Vitest, Testing Library |

## Architecture

The browser never talks to a data source directly. It calls this app's own API routes, a small **backend-for-frontend (BFF)**, and the server side is split into layers that depend only inward:

```
Browser                         Next.js server
───────                         ──────────────
React components                app/api/*/route.ts        Thin HTTP layer: validate input,
  └─ hooks                        │                       call the service, map errors to status codes
      └─ lib/api-client.ts ──────▶│
         (typed fetch)            ▼
                                server/services/          Business logic: sorting, lowest fare per day,
                                  flight-service.ts       tracked-route summaries
                                  │
                                  ▼
                                FlightDataProvider        The interface (the "port")
                                  ▲
                                  │ implements
                                server/providers/mock/    Today's data source (the "adapter")
```

```
src/
  app/                 Routing only: pages and API route handlers
  components/          UI components (no data fetching)
  hooks/               useApiRequest (fetch/cancel/retry), useTrackedRoutes (localStorage)
  lib/                 Typed API client and formatters (browser side)
  shared/              Types, Zod schemas, airports, date helpers (browser + server)
  server/              Server-only code; importing it from the browser fails the build
    container.ts       The one place that chooses the data provider
    providers/         FlightDataProvider interface + mock implementation
    services/          Business logic
    http/              Consistent JSON error responses
```

### API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/flights?origin=SEA&destination=JFK&departFrom=2027-01-11&departTo=2027-02-07` | Search. Returns offers sorted by price, the lowest fare per day, and a `dataSource` object with `isSampleData: true`. |
| `POST /api/tracked` with body `{ "routes": [{ "id", "origin", "destination", "departFrom", "departTo" }] }` | Current lowest fare for each tracked route. Each result is `ok`, `expired` or `error`, so one failing route doesn't fail the rest. |

Errors always look like `{ "error": { "code", "message", "fieldErrors"? } }`. Validation errors are `400`, data source failures `502`, anything else `500`, with no internal details sent to the browser.

### Design decisions

- **Why `/api/tracked` is a POST.** Tracked routes live in the browser's localStorage, which the server can't read. The browser sends the list and gets prices back. It's a POST because a list of up to 20 routes doesn't fit cleanly in a URL. Nothing is saved on the server. Storing the list in server memory would be wiped on every deploy or restart.
- **Money is stored as integer cents** (`{ amountMinor, currency }`), so prices never go through floating-point math.
- **Dates are `"YYYY-MM-DD"` strings and all date math is in UTC.** A departure date is a calendar date, and JavaScript `Date` objects shift it across timezones (Jan 15 becomes Jan 14 in the US). The tests run with a US timezone pinned to catch this.
- **One set of validation rules.** The same Zod schema checks the form and the API (and data read back from localStorage). The API still validates on its own; the browser is never trusted.
- **The URL holds the search.** Submitting the form updates the URL; the page reads it and fetches. That gives bookmarkable searches and a working back button for free.
- **Stale requests are cancelled.** `useApiRequest` aborts the previous request when a new search starts, so a slow old response can't replace a newer one.
- **Facts and judgements are kept apart.** The data provider returns facts about each flight (where it connects, for how long). The service layer adds its judgement, `connectionRisk: { level, reasons }`. A real flight API would get the same warnings without any extra work, and the rules are tested without any UI. Each reason has a code (for logic and tests) and a message (for people).
- **The sample data is deterministic.** It uses a seeded random generator, so the same search returns the same flights, which keeps tests and screenshots stable. Fares follow a few real-world patterns: longer routes cost more, Fridays and Sundays cost more, and prices rise in the last three weeks before departure.

## Swapping in a real flight API

1. Write a class that implements `FlightDataProvider` (`src/server/providers/flight-provider.ts`): map the API's response to `FlightOffer`, and throw `ProviderError` on failures.
2. Use it in `src/server/container.ts` instead of `MockFlightProvider`.

Nothing in the routes, service or UI needs to change. The "Sample data" badge disappears on its own because it reads `dataSource.isSampleData`.

## Running locally

Requires Node.js 20.9 or later (developed on Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Run the tests once |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |

In development the mock provider waits 600 ms per request so loading states are visible. Set `MOCK_LATENCY_MS=0` to turn that off.

## Tests

49 tests across the layers:

- **Schemas and date helpers.** Validation rules, including timezone and daylight-saving edge cases.
- **Mock provider.** Results are deterministic, stay on the requested route and dates, and prices behave as described above.
- **Connection-risk rules.** Each rule, its exact boundaries (45 and 60 minutes), the winter months, and how the overall level is chosen.
- **Service.** Tested with a small fake provider: sorting, lowest fare per day, expired routes, and one route failing without affecting others.
- **API route handlers.** Called directly with `Request` objects: success, `400`, `502` and `500` responses.
- **Search form.** Validation messages, accessibility attributes, and swapping airports.

## Limitations and next steps

- Tracked routes are stored per browser. Accounts and a database would let them sync across devices.
- No price history yet. Storing a daily snapshot per tracked route would allow a trend chart and alerts.
- Connection warnings use simplified, fixed rules (for example, under 45 minutes is "tight"). Real minimum connection times are published per airport and vary by terminal and by domestic or international flights.
- Daylight saving time is ignored in the sample data's arrival times. A real provider returns local times itself.
- One-way searches only, 15 US airports, light theme only.
- No end-to-end browser tests yet (Playwright would be the next addition).

## License

[MIT](LICENSE)

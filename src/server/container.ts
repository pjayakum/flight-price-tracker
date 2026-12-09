import "server-only";
import { MockFlightProvider } from "./providers/mock/mock-flight-provider";
import { createFlightService } from "./services/flight-service";

/**
 * The composition root: the one place that decides which provider the
 * app uses. Swapping in a real flight API means changing this line.
 *
 * MOCK_LATENCY_MS adds a fake network delay (default 600ms in development)
 * so the loading states are visible. Tests run with no delay.
 */
const latencyMs = Number(process.env.MOCK_LATENCY_MS ?? (process.env.NODE_ENV === "development" ? 600 : 0));

export const flightService = createFlightService(new MockFlightProvider({ latencyMs }));

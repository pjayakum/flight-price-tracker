import { describe, expect, it } from "vitest";
import { addDays, todayIso } from "@/shared/date-utils";
import type { ApiErrorBody, TrackedSummaryResponse } from "@/shared/types";
import { POST } from "./route";

function post(body: string) {
  return POST(new Request("http://localhost/api/tracked", { method: "POST", body }));
}

const start = addDays(todayIso(), 30);

describe("POST /api/tracked", () => {
  it("returns a summary for each route, in order", async () => {
    const response = await post(
      JSON.stringify({
        routes: [
          { id: "future", origin: "SEA", destination: "LAX", departFrom: start, departTo: addDays(start, 5) },
          { id: "past", origin: "SEA", destination: "LAX", departFrom: "2024-01-01", departTo: "2024-01-05" },
        ],
      }),
    );
    expect(response.status).toBe(200);

    const { summaries } = (await response.json()) as TrackedSummaryResponse;
    expect(summaries.map((s) => [s.id, s.status])).toEqual([
      ["future", "ok"],
      ["past", "expired"],
    ]);
  });

  it("returns 400 for a body that isn't JSON", async () => {
    const response = await post("not json");
    expect(response.status).toBe(400);
    expect(((await response.json()) as ApiErrorBody).error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 400 for a route with invalid fields", async () => {
    const response = await post(
      JSON.stringify({ routes: [{ id: "x", origin: "SEA", destination: "SEA", departFrom: start, departTo: start }] }),
    );
    expect(response.status).toBe(400);
  });
});

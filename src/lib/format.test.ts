import { describe, expect, it } from "vitest";
import { formatDuration } from "./format";

describe("formatDuration", () => {
  it("drops the hours when under an hour, and the minutes when on the hour", () => {
    expect(formatDuration(50)).toBe("50m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(135)).toBe("2h 15m");
  });
});

import { describe, expect, it } from "vitest";
import { addDays, dayOfWeek, daysBetween, eachDay, todayIso } from "./date-utils";

// vitest.config pins TZ to America/Los_Angeles, so these would catch
// any accidental use of local time.
describe("date-utils", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("ignores daylight saving changes", () => {
    // US clocks spring forward on 2027-03-14; a local-time version would be off by an hour here.
    expect(addDays("2027-03-13", 2)).toBe("2027-03-15");
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
  });

  it("lists every day in a range, both ends included", () => {
    expect(eachDay("2027-01-30", "2027-02-02")).toEqual(["2027-01-30", "2027-01-31", "2027-02-01", "2027-02-02"]);
  });

  it("gets the weekday without shifting the date", () => {
    expect(dayOfWeek("2027-01-15")).toBe(5); // a Friday
  });

  it("uses the UTC date for today", () => {
    // 8pm in Seattle on Dec 8 is already Dec 9 in UTC.
    expect(todayIso(new Date("2026-12-09T04:00:00Z"))).toBe("2026-12-09");
  });
});

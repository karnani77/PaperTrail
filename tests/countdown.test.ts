import { describe, it, expect } from "vitest";
import {
  getWorkingDaysDifference,
  getDeadlineLabel,
} from "../src/lib/dates";

describe("Working day countdown", () => {
  it("excludes weekends", () => {
    expect(
      getWorkingDaysDifference("2027-01-08", "2027-01-11")
    ).toBe(1);
  });

  it("calculates remaining working days", () => {
    expect(
      getWorkingDaysDifference("2027-01-11", "2027-01-15")
    ).toBe(4);
  });

  it("calculates overdue working days", () => {
    expect(
      getWorkingDaysDifference("2027-01-11", "2027-01-07")
    ).toBe(-2);
  });

  it("returns zero for the same date", () => {
    expect(
      getWorkingDaysDifference("2027-01-11", "2027-01-11")
    ).toBe(0);
  });

  it("labels orders due today", () => {
    expect(
      getDeadlineLabel("2027-01-11", "RECEIVED")
    ).toBe("Due today");
  });

  it("labels overdue orders", () => {
    expect(
      getDeadlineLabel("2027-01-07", "SUBMITTED")
    ).toBe("2 working days overdue");
  });

  it("handles singular working day", () => {
    expect(
      getDeadlineLabel("2027-01-12", "RECEIVED")
    ).toBe("1 working day left");
  });

  it("excludes delivered orders from countdowns", () => {
    expect(
      getDeadlineLabel("2026-12-30", "DELIVERED")
    ).toBe("Completed");
  });
});
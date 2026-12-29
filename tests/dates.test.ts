import { describe, it, expect } from "vitest";
import {
  dateOnly,
  formatDate,
  addWorkingDays,
  getDueDate,
  getDeadlineStatus,
} from "../src/lib/dates";

describe("Working day calculations", () => {
  it("starts counting from the next working day", () => {
    const result = addWorkingDays(
      dateOnly("2027-01-11"), 1
    );

    expect(formatDate(result)).toBe("2027-01-12");
  });

  it("skips Saturday and Sunday", () => {
    const result = addWorkingDays(
      dateOnly("2027-01-08"), 1
    );

    expect(formatDate(result)).toBe("2027-01-11");
  });

  it("handles orders received on weekends", () => {
    const result = addWorkingDays(
      dateOnly("2027-01-02"), 10
    );

    expect(formatDate(result)).toBe("2027-01-15");
  });

  it("handles fingerprint service deadlines", () => {
    const result = addWorkingDays(
      dateOnly("2027-01-07"), 3
    );

    expect(formatDate(result)).toBe("2027-01-12");
  });

  it("handles apostille service deadlines", () => {
    const result = addWorkingDays(
      dateOnly("2026-12-31"), 7
    );

    expect(formatDate(result)).toBe("2027-01-11");
  });

  it("handles police certificate deadlines", () => {
    const result = addWorkingDays(
      dateOnly("2026-12-24"), 10
    );

    expect(formatDate(result)).toBe("2027-01-07");
  });

  it("handles zero additional working days", () => {
    const result = addWorkingDays(
      dateOnly("2027-01-11"), 0
    );

    expect(formatDate(result)).toBe("2027-01-11");
  });
});


describe("Service deadlines", () => {
  it("uses 10 working days for police certificates", () => {
    expect(
      formatDate(getDueDate("2026-12-24", "POLICE_CERT"))
    ).toBe("2027-01-07");
  });

  it("uses 7 working days for apostille", () => {
    expect(
      formatDate(getDueDate("2026-12-31", "APOSTILLE"))
    ).toBe("2027-01-11");
  });

  it("uses 3 working days for fingerprints", () => {
    expect(
      formatDate(getDueDate("2027-01-07", "FINGERPRINT"))
    ).toBe("2027-01-12");
  });
});

describe("Deadline status calculations", () => {
  const today = "2027-01-11";

  it("marks overdue orders as LATE", () => {
    expect(
      getDeadlineStatus("2027-01-08", "SUBMITTED", today)
    ).toBe("LATE");
  });

  it("marks orders due today as AT_RISK", () => {
    expect(
      getDeadlineStatus("2027-01-11", "RECEIVED", today)
    ).toBe("AT_RISK");
  });

  it("marks orders due tomorrow as AT_RISK", () => {
    expect(
      getDeadlineStatus("2027-01-12", "RECEIVED", today)
    ).toBe("AT_RISK");
  });

  it("includes the second working day in AT_RISK", () => {
    expect(
      getDeadlineStatus("2027-01-13", "RECEIVED", today)
    ).toBe("AT_RISK");
  });

  it("marks orders beyond the risk window as ON_TRACK", () => {
    expect(
      getDeadlineStatus("2027-01-14", "RECEIVED", today)
    ).toBe("ON_TRACK");
  });

  it("marks delivered orders as COMPLETED even if overdue", () => {
    expect(
      getDeadlineStatus("2027-01-07", "DELIVERED", today)
    ).toBe("COMPLETED");
  });

  it("does not pause deadlines for orders on hold", () => {
    expect(
      getDeadlineStatus("2027-01-06", "ON_HOLD", today)
    ).toBe("LATE");
  });

  it("skips weekends when calculating the risk window", () => {
    expect(
      getDeadlineStatus(
        "2027-01-12",
        "RECEIVED",
        "2027-01-08"
      )
    ).toBe("AT_RISK");
  });

  it("uses the configured working date by default", () => {
    expect(
      getDeadlineStatus("2027-01-11", "RECEIVED")
    ).toBe("AT_RISK");
  });
});


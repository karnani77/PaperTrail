
import { describe, it, expect } from "vitest";
import type { Stage } from "@prisma/client";
import { transitionOrder } from "../src/lib/transitions";

function makeOrder(
  stage: Stage,
  heldFrom: Stage | null = null,
  holdReason: string | null = null
) {
  return {
    stage,
    heldFrom,
    holdReason,
  };
}

describe("Order stage transitions", () => {
  it("advances RECEIVED to DOCS_CHECKED", () => {
    const result = transitionOrder(
      makeOrder("RECEIVED"), "ADVANCE"
    );

    expect(result.stage).toBe("DOCS_CHECKED");
  });

  it("advances DOCS_CHECKED to SUBMITTED", () => {
    const result = transitionOrder(
      makeOrder("DOCS_CHECKED"), "ADVANCE"
    );

    expect(result.stage).toBe("SUBMITTED");
  });

  it("advances SUBMITTED to ISSUED", () => {
    const result = transitionOrder(
      makeOrder("SUBMITTED"), "ADVANCE"
    );

    expect(result.stage).toBe("ISSUED");
  });

  it("advances ISSUED to DELIVERED", () => {
    const result = transitionOrder(
      makeOrder("ISSUED"), "ADVANCE"
    );

    expect(result.stage).toBe("DELIVERED");
  });

  it("prevents advancing delivered orders", () => {
    expect(() =>
      transitionOrder(makeOrder("DELIVERED"), "ADVANCE")
    ).toThrow("Delivered orders cannot be changed.");
  });

  it("prevents putting delivered orders on hold", () => {
    expect(() =>
      transitionOrder(
        makeOrder("DELIVERED"), "HOLD", "Missing document"
      )
    ).toThrow("Delivered orders cannot be changed.");
  });

  it("puts an order on hold and remembers its stage", () => {
    const result = transitionOrder(
      makeOrder("SUBMITTED"),
      "HOLD",
      "Passport scan unreadable"
    );

    expect(result).toEqual({
      stage: "ON_HOLD",
      heldFrom: "SUBMITTED",
      holdReason: "Passport scan unreadable",
    });
  });

  it("rejects a hold without a reason", () => {
    expect(() =>
      transitionOrder(makeOrder("RECEIVED"), "HOLD")
    ).toThrow("A hold reason is required.");
  });

  it("rejects whitespace-only hold reasons", () => {
    expect(() =>
      transitionOrder(makeOrder("RECEIVED"), "HOLD", "   ")
    ).toThrow("A hold reason is required.");
  });

  it("trims unnecessary whitespace from hold reasons", () => {
    const result = transitionOrder(
      makeOrder("RECEIVED"),
      "HOLD",
      "  Missing passport  "
    );

    expect(result.holdReason).toBe("Missing passport");
  });

  it("prevents advancing an order on hold", () => {
    expect(() =>
      transitionOrder(
        makeOrder("ON_HOLD", "RECEIVED"), "ADVANCE"
      )
    ).toThrow("This order cannot advance.");
  });

  it("prevents putting an already blocked order on hold", () => {
    expect(() =>
      transitionOrder(
        makeOrder("ON_HOLD", "RECEIVED"),
        "HOLD",
        "Another reason"
      )
    ).toThrow("Order is already on hold.");
  });

  it("resumes to the previous stage and clears hold details", () => {
    const result = transitionOrder(
      makeOrder("ON_HOLD", "DOCS_CHECKED", "Missing scan"),
      "RESUME"
    );

    expect(result).toEqual({
      stage: "DOCS_CHECKED",
      heldFrom: null,
      holdReason: null,
    });
  });

  it("resumes imported orders with missing hold reasons", () => {
    const result = transitionOrder(
      makeOrder("ON_HOLD", "DOCS_CHECKED", null),
      "RESUME"
    );

    expect(result.stage).toBe("DOCS_CHECKED");
  });

  it("rejects resuming an order that is not on hold", () => {
    expect(() =>
      transitionOrder(makeOrder("SUBMITTED"), "RESUME")
    ).toThrow("Order is not on hold.");
  });

  it("rejects resuming without a valid previous stage", () => {
    expect(() =>
      transitionOrder(makeOrder("ON_HOLD"), "RESUME")
    ).toThrow("Invalid previous stage.");
  });

  it("rejects resuming to DELIVERED", () => {
    expect(() =>
      transitionOrder(
        makeOrder("ON_HOLD", "DELIVERED"), "RESUME"
      )
    ).toThrow("Invalid previous stage.");
  });

  it("rejects resuming to ON_HOLD", () => {
    expect(() =>
      transitionOrder(
        makeOrder("ON_HOLD", "ON_HOLD"), "RESUME"
      )
    ).toThrow("Invalid previous stage.");
  });
});

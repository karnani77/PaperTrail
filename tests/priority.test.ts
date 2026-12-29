
import { describe, it, expect } from "vitest";
import type { Order } from "../src/lib/types";

import {
  getEffectiveDeadline,
  getPriorityQueue,
  getBlockedOrders,
  getPriorityReason,
} from "../src/lib/priority";

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1,
    reference: "PT-1001",
    customerName: "Test Customer",
    email: "test@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-01",
    stage: "RECEIVED",
    stageSince: "2027-01-01",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    dueDate: "2027-01-15",
    deadlineStatus: "ON_TRACK",
    ...overrides,
  };
}

describe("Priority queue", () => {
  it("uses an earlier customer deadline", () => {
    const order = makeOrder({
      dueDate: "2027-01-22",
      neededBy: "2027-01-14",
    });

    expect(getEffectiveDeadline(order))
      .toBe("2027-01-14");
  });

  it("keeps the service deadline if it is earlier", () => {
    const order = makeOrder({
      dueDate: "2027-01-15",
      neededBy: "2027-01-20",
    });

    expect(getEffectiveDeadline(order))
      .toBe("2027-01-15");
  });

  it("prioritizes overdue orders", () => {
    const orders = [
      makeOrder({
        reference: "PT-1001",
        dueDate: "2027-01-15",
      }),
      makeOrder({
        reference: "PT-1002",
        dueDate: "2027-01-08",
      }),
    ];

    expect(getPriorityQueue(orders)[0].reference)
      .toBe("PT-1002");
  });

  it("excludes delivered and blocked orders", () => {
    const orders = [
      makeOrder({ stage: "DELIVERED" }),
      makeOrder({ stage: "ON_HOLD" }),
      makeOrder({ stage: "RECEIVED" }),
    ];

    expect(getPriorityQueue(orders)).toHaveLength(1);
  });

  it("returns blocked orders separately", () => {
    const orders = [
      makeOrder({ stage: "ON_HOLD" }),
      makeOrder({ stage: "RECEIVED" }),
    ];

    expect(getBlockedOrders(orders)).toHaveLength(1);
  });

  it("prioritizes older stages when deadlines match", () => {
    const orders = [
      makeOrder({
        reference: "PT-1001",
        stageSince: "2027-01-08",
      }),
      makeOrder({
        reference: "PT-1002",
        stageSince: "2027-01-04",
      }),
    ];

    expect(getPriorityQueue(orders)[0].reference)
      .toBe("PT-1002");
  });

  it("uses reference as the final tie-breaker", () => {
    const orders = [
      makeOrder({ reference: "PT-1002" }),
      makeOrder({ reference: "PT-1001" }),
    ];

    expect(getPriorityQueue(orders)[0].reference)
      .toBe("PT-1001");
  });

  it("limits recommendations to 10 out of 40 orders", () => {
    const orders = Array.from(
      { length: 40 },
      (_, index) =>
        makeOrder({
          id: index + 1,
          reference: `PT-${1001 + index}`,
        })
    );

    expect(getPriorityQueue(orders)).toHaveLength(10);
  });

  it("explains overdue deadlines", () => {
    const order = makeOrder({
      dueDate: "2027-01-08",
    });

    expect(getPriorityReason(order))
      .toBe("Service deadline overdue");
  });

  it("handles an empty order list", () => {
    expect(getPriorityQueue([])).toEqual([]);
  });
});

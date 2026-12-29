
import type { Order } from "./types";
import { TODAY } from "./config";
import {
  dateOnly,
  formatDate,
  addWorkingDays,
} from "./dates";

export const DAILY_CAPACITY = 10;

export function getEffectiveDeadline(order: Order): string {
  const serviceDue = formatDate(order.dueDate);

  if (!order.neededBy) {
    return serviceDue;
  }

  const customerDue = formatDate(order.neededBy);

  return customerDue < serviceDue
    ? customerDue
    : serviceDue;
}

export function getPriorityReason(order: Order): string {
  const deadline = getEffectiveDeadline(order);
  const today = dateOnly(TODAY);

  const customerEarlier =
    order.neededBy !== null &&
    formatDate(order.neededBy) < order.dueDate;

  const deadlineType = customerEarlier
    ? "Customer deadline"
    : "Service deadline";

  if (dateOnly(deadline) < today) {
    return `${deadlineType} overdue`;
  }

  if (deadline === TODAY) {
    return `${deadlineType} is today`;
  }

  if (
    dateOnly(deadline) <= addWorkingDays(today, 2)
  ) {
    return `${deadlineType} within 2 working days`;
  }

  return `${deadlineType}: ${deadline}`;
}

function compareOrders(a: Order, b: Order): number {
  const deadlineComparison =
    getEffectiveDeadline(a).localeCompare(
      getEffectiveDeadline(b)
    );

  if (deadlineComparison !== 0) {
    return deadlineComparison;
  }

  const stageComparison =
    a.stageSince.localeCompare(b.stageSince);

  if (stageComparison !== 0) {
    return stageComparison;
  }

  return a.reference.localeCompare(b.reference);
}

export function getPriorityQueue(
  orders: Order[],
  capacity: number = DAILY_CAPACITY
): Order[] {
  return orders
    .filter(
      (order) =>
        order.stage !== "DELIVERED" &&
        order.stage !== "ON_HOLD"
    )
    .sort(compareOrders)
    .slice(0, capacity);
}

export function getBlockedOrders(
  orders: Order[]
): Order[] {
  return orders
    .filter((order) => order.stage === "ON_HOLD")
    .sort(compareOrders);
}

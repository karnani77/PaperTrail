
import { Stage } from "@prisma/client";

export const NEXT_STAGE: Partial<Record<Stage, Stage>> = {
  RECEIVED: "DOCS_CHECKED",
  DOCS_CHECKED: "SUBMITTED",
  SUBMITTED: "ISSUED",
  ISSUED: "DELIVERED",
};

export type OrderAction = "ADVANCE" | "HOLD" | "RESUME";

type OrderState = {
  stage: Stage;
  heldFrom: Stage | null;
  holdReason: string | null;
};

export function transitionOrder(
  order: OrderState,
  action: OrderAction,
  reason?: string
): OrderState {
  if (order.stage === "DELIVERED") {
    throw new Error("Delivered orders cannot be changed.");
  }

  if (action === "ADVANCE") {
    const nextStage = NEXT_STAGE[order.stage];

    if (!nextStage) {
      throw new Error("This order cannot advance.");
    }

    return {
      stage: nextStage,
      heldFrom: null,
      holdReason: null,
    };
  }

  if (action === "HOLD") {
    if (order.stage === "ON_HOLD") {
      throw new Error("Order is already on hold.");
    }

    if (!reason?.trim()) {
      throw new Error("A hold reason is required.");
    }

    return {
      stage: "ON_HOLD",
      heldFrom: order.stage,
      holdReason: reason.trim(),
    };
  }

  if (action === "RESUME") {
    if (order.stage !== "ON_HOLD") {
      throw new Error("Order is not on hold.");
    }

    if (
      !order.heldFrom ||
      order.heldFrom === "ON_HOLD" ||
      order.heldFrom === "DELIVERED"
    ) {
      throw new Error("Invalid previous stage.");
    }

    return {
      stage: order.heldFrom,
      heldFrom: null,
      holdReason: null,
    };
  }

  throw new Error("Invalid order action.");
}

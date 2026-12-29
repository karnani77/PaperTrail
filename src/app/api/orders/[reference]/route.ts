
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TODAY } from "@/lib/config";
import { transitionOrder } from "@/lib/transitions";

type Context = {
  params: Promise<{ reference: string }>;
};

export async function PATCH(
  request: Request,
  context: Context
) {
  try {
    const { reference } = await context.params;

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { action, changedBy, reason } = body;

    if (
      action !== "ADVANCE" &&
      action !== "HOLD" &&
      action !== "RESUME"
    ) {
      return NextResponse.json(
        { error: "Invalid action." },
        { status: 400 }
      );
    }

    if (
      typeof changedBy !== "string" ||
      !changedBy.trim()
    ) {
      return NextResponse.json(
        { error: "Staff name is required." },
        { status: 400 }
      );
    }

    if (
      reason !== undefined &&
      typeof reason !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid hold reason." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const order = await tx.order.findUnique({
          where: { reference },
        });

        if (!order) {
          return {
            status: 404,
            data: { error: "Order not found." },
          };
        }

        let nextState;

        try {
          nextState = transitionOrder(
            order,
            action,
            reason
          );
        } catch (error) {
          return {
            status: 400,
            data: {
              error:
                error instanceof Error
                  ? error.message
                  : "Invalid transition.",
            },
          };
        }

        const updated = await tx.order.update({
          where: { id: order.id },
          data: {
            ...nextState,
            stageSince: new Date(TODAY),
          },
        });

        await tx.orderHistory.create({
          data: {
            orderId: order.id,
            previousStage: order.stage,
            newStage: updated.stage,
            changedBy: changedBy.trim(),
            reason:
              action === "HOLD"
                ? nextState.holdReason
                : null,
          },
        });

        return {
          status: 200,
          data: updated,
        };
      }
    );

    return NextResponse.json(result.data, {
      status: result.status,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to update order." },
      { status: 500 }
    );
  }
}

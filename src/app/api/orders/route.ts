
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getDueDate,
  getDeadlineStatus,
  formatDate,
} from "@/lib/dates";

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      orderBy: {
        reference: "asc",
      },
    });

    const result = orders.map((order) => {
      const dueDate = getDueDate(
        order.receivedOn,
        order.service
      );

      return {
        ...order,
        dueDate: formatDate(dueDate),
        deadlineStatus: getDeadlineStatus(
          dueDate,
          order.stage
        ),
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to retrieve orders." },
      { status: 500 }
    );
  }
}

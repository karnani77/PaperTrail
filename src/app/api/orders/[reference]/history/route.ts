
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
  params: Promise<{ reference: string }>;
};

export async function GET(
  request: Request,
  context: Context
) {
  try {
    const { reference } = await context.params;

    const order = await prisma.order.findUnique({
      where: { reference },
      select: {
        history: {
          orderBy: [
            { changedAt: "desc" },
            { id: "desc" },
          ],
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(order.history);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to retrieve history." },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CUSTOMER_STATUS = {
  RECEIVED: "We have received your order.",
  DOCS_CHECKED: "Your documents have been verified.",
  SUBMITTED: "Your application has been submitted.",
  ISSUED: "Your document has been issued.",
  DELIVERED: "Your order has been delivered.",
  ON_HOLD: "Your order is temporarily on hold. Please contact support.",
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 }
      );
    }

    const { reference, email } = body;

    if (
      typeof reference !== "string" ||
      typeof email !== "string" ||
      !reference.trim() ||
      !email.trim()
    ) {
      return NextResponse.json(
        { error: "Reference and email are required." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        reference: reference.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
      },
      select: {
        reference: true,
        service: true,
        stage: true,
        stageSince: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          error:
            "No order matches the provided reference and email.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...order,
      message: CUSTOMER_STATUS[order.stage],
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Unable to retrieve order." },
      { status: 500 }
    );
  }
}

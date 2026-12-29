
import { PrismaClient, Service, Stage } from "@prisma/client";
import orders from "../orders.json";

const prisma = new PrismaClient();

async function main() {
  for (const order of orders) {
    await prisma.order.upsert({
      where: {
        reference: order.reference,
      },
      update: {},
      create: {
        reference: order.reference,
        customerName: order.customerName,
        email: order.email.trim().toLowerCase(),
        service: order.service as Service,
        receivedOn: new Date(order.receivedOn),
        stage: order.stage as Stage,
        stageSince: new Date(order.stageSince),
        neededBy: order.neededBy
          ? new Date(order.neededBy)
          : null,
        heldFrom: order.heldFrom
          ? (order.heldFrom as Stage)
          : null,
        holdReason: order.holdReason,
      },
    });

    console.log(`Processed ${order.reference}`);

    if (order.stage === "ON_HOLD" && !order.holdReason) {
      console.warn(
        `Warning: ${order.reference} has no hold reason`
      );
    }
  }

  const count = await prisma.order.count();
  console.log(`Database contains ${count} orders.`);
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

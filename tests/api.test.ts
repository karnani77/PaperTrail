
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from "vitest";

import { PrismaClient } from "@prisma/client";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Create an isolated temporary database.
const testDir = mkdtempSync(join(tmpdir(), "papertrail-"));

const databaseUrl =
  "file:" + join(testDir, "test.db").replaceAll("\\", "/");

const testPrisma = new PrismaClient({
  datasourceUrl: databaseUrl,
});

// Use the test database instead of the real database.
vi.mock("../src/lib/prisma", () => ({
  prisma: testPrisma,
}));

let PATCH: typeof import(
  "../src/app/api/orders/[reference]/route"
).PATCH;

let GET: typeof import(
  "../src/app/api/orders/[reference]/history/route"
).GET;

let POST: typeof import(
  "../src/app/api/track/route"
).POST;

const reference = "TEST-1001";

function context(ref = reference) {
  return {
    params: Promise.resolve({ reference: ref }),
  };
}

function request(
  path: string,
  method: string,
  body: object
) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function update(
  body: object,
  ref = reference
) {
  return PATCH(
    request(`/api/orders/${ref}`, "PATCH", body),
    context(ref)
  );
}

beforeAll(async () => {
  // Apply our real migrations to the test database.
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/prisma/build/index.js"),
      "migrate",
      "deploy",
    ],
    {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
      stdio: "pipe",
    }
  );

  ({ PATCH } = await import(
    "../src/app/api/orders/[reference]/route"
  ));

  ({ GET } = await import(
    "../src/app/api/orders/[reference]/history/route"
  ));

  ({ POST } = await import(
    "../src/app/api/track/route"
  ));
});

beforeEach(async () => {
  // Reset only the isolated test database.
  await testPrisma.orderHistory.deleteMany();
  await testPrisma.order.deleteMany();

  await testPrisma.order.create({
    data: {
      reference,
      customerName: "Test Customer",
      email: "customer@example.com",
      service: "FINGERPRINT",
      receivedOn: new Date("2027-01-07"),
      stage: "RECEIVED",
      stageSince: new Date("2027-01-07"),
    },
  });
});

afterAll(async () => {
  await testPrisma.$disconnect();

  rmSync(testDir, {
    recursive: true,
    force: true,
  });
});

describe("Order management API", () => {
  it("persists a valid stage transition", async () => {
    const response = await update({
      action: "ADVANCE",
      changedBy: "Test Employee",
    });

    expect(response.status).toBe(200);

    const order = await testPrisma.order.findUnique({
      where: { reference },
    });

    expect(order?.stage).toBe("DOCS_CHECKED");
  });

  it("creates an audit record for a successful update", async () => {
    await update({
      action: "ADVANCE",
      changedBy: "Test Employee",
    });

    const history =
      await testPrisma.orderHistory.findMany();

    expect(history).toHaveLength(1);

    expect(history[0]).toMatchObject({
      previousStage: "RECEIVED",
      newStage: "DOCS_CHECKED",
      changedBy: "Test Employee",
    });

    expect(history[0].changedAt)
      .toBeInstanceOf(Date);
  });

  it("rejects invalid actions without changing data", async () => {
    const response = await update({
      action: "DELIVERED",
      changedBy: "Test Employee",
    });

    expect(response.status).toBe(400);

    const order = await testPrisma.order.findUnique({
      where: { reference },
    });

    expect(order?.stage).toBe("RECEIVED");

    expect(
      await testPrisma.orderHistory.count()
    ).toBe(0);
  });

  it("rejects missing staff names", async () => {
    const response = await update({
      action: "ADVANCE",
      changedBy: " ",
    });

    expect(response.status).toBe(400);

    expect(
      await testPrisma.orderHistory.count()
    ).toBe(0);
  });

  it("rejects holds without a reason", async () => {
    const response = await update({
      action: "HOLD",
      changedBy: "Test Employee",
    });

    expect(response.status).toBe(400);

    const order = await testPrisma.order.findUnique({
      where: { reference },
    });

    expect(order?.stage).toBe("RECEIVED");

    expect(
      await testPrisma.orderHistory.count()
    ).toBe(0);
  });

  it("persists hold and resume operations", async () => {
    const hold = await update({
      action: "HOLD",
      changedBy: "Test Employee",
      reason: "Missing passport",
    });

    expect(hold.status).toBe(200);

    const held = await testPrisma.order.findUnique({
      where: { reference },
    });

    expect(held).toMatchObject({
      stage: "ON_HOLD",
      heldFrom: "RECEIVED",
      holdReason: "Missing passport",
    });

    const resume = await update({
      action: "RESUME",
      changedBy: "Test Employee",
    });

    expect(resume.status).toBe(200);

    const resumed = await testPrisma.order.findUnique({
      where: { reference },
    });

    expect(resumed).toMatchObject({
      stage: "RECEIVED",
      heldFrom: null,
      holdReason: null,
    });

    expect(
      await testPrisma.orderHistory.count()
    ).toBe(2);
  });

  it("rejects modifications to delivered orders", async () => {
    await testPrisma.order.update({
      where: { reference },
      data: { stage: "DELIVERED" },
    });

    const response = await update({
      action: "ADVANCE",
      changedBy: "Test Employee",
    });

    expect(response.status).toBe(400);

    expect(
      await testPrisma.orderHistory.count()
    ).toBe(0);
  });

  it("returns 404 for nonexistent orders", async () => {
    const response = await update(
      {
        action: "ADVANCE",
        changedBy: "Test Employee",
      },
      "DOES-NOT-EXIST"
    );

    expect(response.status).toBe(404);
  });

  it("retrieves recorded audit history", async () => {
    await update({
      action: "ADVANCE",
      changedBy: "Test Employee",
    });

    const response = await GET(
      new Request(
        `http://localhost/api/orders/${reference}/history`
      ),
      context()
    );

    expect(response.status).toBe(200);

    const history = await response.json();

    expect(history).toHaveLength(1);
    expect(history[0].changedBy).toBe("Test Employee");
    expect(history[0].newStage).toBe("DOCS_CHECKED");
  });
});

describe("Customer tracking API", () => {
  it("accepts normalized email and reference", async () => {
    const response = await POST(
      request("/api/track", "POST", {
        reference: " test-1001 ",
        email: " Customer@Example.com ",
      })
    );

    expect(response.status).toBe(200);

    const data = await response.json();

    expect(data.reference).toBe(reference);
    expect(data.stage).toBe("RECEIVED");
  });

  it("rejects incorrect customer credentials", async () => {
    const response = await POST(
      request("/api/track", "POST", {
        reference,
        email: "wrong@example.com",
      })
    );

    expect(response.status).toBe(404);
  });

  it("does not expose internal order information", async () => {
    await update({
      action: "HOLD",
      changedBy: "Internal Employee",
      reason: "Internal hold reason",
    });

    const response = await POST(
      request("/api/track", "POST", {
        reference,
        email: "customer@example.com",
      })
    );

    expect(response.status).toBe(200);

    const data = await response.json();

    expect(data.stage).toBe("ON_HOLD");

    expect(Object.keys(data).sort()).toEqual(
      [
        "reference",
        "service",
        "stage",
        "stageSince",
        "message",
      ].sort()
    );
  });

  it("reflects changes made by operations staff", async () => {
    await update({
      action: "ADVANCE",
      changedBy: "Test Employee",
    });

    const response = await POST(
      request("/api/track", "POST", {
        reference,
        email: "customer@example.com",
      })
    );

    expect(response.status).toBe(200);

    const data = await response.json();

    expect(data.stage).toBe("DOCS_CHECKED");
    expect(data.message).toBe(
      "Your documents have been verified."
    );
  });
});

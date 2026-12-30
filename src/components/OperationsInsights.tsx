import type { Order } from "@/lib/types";

const STAGES = [
  {
    name: "RECEIVED",
    label: "Received",
    color: "bg-sky-500",
  },
  {
    name: "DOCS_CHECKED",
    label: "Docs checked",
    color: "bg-indigo-500",
  },
  {
    name: "SUBMITTED",
    label: "Submitted",
    color: "bg-violet-500",
  },
  {
    name: "ISSUED",
    label: "Issued",
    color: "bg-teal-500",
  },
  {
    name: "DELIVERED",
    label: "Delivered",
    color: "bg-emerald-500",
  },
  {
    name: "ON_HOLD",
    label: "On hold",
    color: "bg-amber-500",
  },
];

type Props = {
  orders: Order[];
  onSelect: (order: Order) => void;
  onStageSelect: (stage: string) => void;
};

export default function OperationsInsights({
  orders,
  onSelect,
  onStageSelect,
}: Props) {
  const distribution = STAGES.map((stage) => ({
    ...stage,
    count: orders.filter(
      (order) => order.stage === stage.name
    ).length,
  }));

  const missingReasons = orders.filter(
    (order) =>
      order.stage === "ON_HOLD" &&
      !order.holdReason?.trim()
  );

  const groups = new Map<string, Order[]>();

  for (const order of orders) {
    const key = JSON.stringify([
      order.email.trim().toLowerCase(),
      order.service,
      order.receivedOn.slice(0, 10),
      order.neededBy?.slice(0, 10) ?? null,
    ]);

    const group = groups.get(key) || [];
    group.push(order);
    groups.set(key, group);
  }

  const possibleDuplicates = Array.from(
    groups.values()
  ).filter((group) => group.length > 1);

  const alertCount =
    missingReasons.length + possibleDuplicates.length;

  return (
    <div className="mb-8 grid gap-5 lg:grid-cols-2">

      {/* Workflow distribution */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-semibold">
          Workflow distribution
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Select a stage to filter the order list.
        </p>

        <div className="mt-5 flex h-4 overflow-hidden rounded-full bg-slate-100">
          {distribution.map((stage) => (
            <div
              key={stage.name}
              className={stage.color}
              style={{
                width: `${
                  orders.length
                    ? (stage.count / orders.length) * 100
                    : 0
                }%`,
              }}
              title={`${stage.label}: ${stage.count}`}
            />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {distribution.map((stage) => (
            <button
              key={stage.name}
              onClick={() => onStageSelect(stage.name)}
              className="rounded-lg border border-slate-100 p-3 text-left hover:border-teal-500"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${stage.color}`}
                />

                <span className="text-xs text-slate-500">
                  {stage.label}
                </span>
              </div>

              <p className="mt-1 text-xl font-bold">
                {stage.count}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Data quality alerts */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Data quality
          </h3>

          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
            {alertCount} to review
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Potential issues requiring human review.
        </p>

        <div className="mt-4 space-y-3">
          {missingReasons.map((order) => (
            <div
              key={order.reference}
              className="rounded-lg border border-amber-200 bg-amber-50 p-3"
            >
              <p className="text-sm font-semibold text-amber-800">
                Missing hold reason
              </p>

              <button
                onClick={() => onSelect(order)}
                className="mt-1 text-sm font-medium text-teal-700 hover:underline"
              >
                {order.reference}
              </button>

              <p className="mt-1 text-xs text-slate-600">
                Imported order requires clarification.
              </p>
            </div>
          ))}

          {possibleDuplicates.map((group) => (
            <div
              key={group[0].reference}
              className="rounded-lg border border-sky-200 bg-sky-50 p-3"
            >
              <p className="text-sm font-semibold text-sky-800">
                Possible duplicate orders
              </p>

              <div className="mt-1 flex flex-wrap gap-3">
                {group.map((order) => (
                  <button
                    key={order.reference}
                    onClick={() => onSelect(order)}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    {order.reference}
                  </button>
                ))}
              </div>

              <p className="mt-1 text-xs text-slate-600">
                Matching customer email, service and dates.
                Both records are preserved.
              </p>
            </div>
          ))}

          {alertCount === 0 && (
            <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
              No data quality issues detected.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

"use client";

import type { Order } from "@/lib/types";
import {
  DAILY_CAPACITY,
  getPriorityQueue,
  getBlockedOrders,
  getEffectiveDeadline,
  getPriorityReason,
} from "@/lib/priority";

type Props = {
  orders: Order[];
  onSelect: (order: Order) => void;
};

export default function PriorityQueue({
  orders,
  onSelect,
}: Props) {
  const [queue, blocked] = [
    getPriorityQueue(orders),
    getBlockedOrders(orders),
  ];

  const actionableCount = orders.filter(
    (order) =>
      order.stage !== "DELIVERED" &&
      order.stage !== "ON_HOLD"
  ).length;

  return (
    <section className="mb-8 rounded-xl border border-slate-200 bg-white">

      <div className="border-b border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-teal-700">
              Daily action plan
            </p>

            <h3 className="text-xl font-bold">
              What should we work on today?
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Ranked by the earliest service or customer
              deadline, then time spent in the current stage.
            </p>
          </div>

          <div className="rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <strong>{queue.length} / {DAILY_CAPACITY}</strong>
            {" "}daily capacity
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-3">

        <div className="lg:col-span-2">
          <h4 className="mb-3 font-semibold">
            Recommended orders
          </h4>

          {queue.length === 0 ? (
            <p className="text-sm text-slate-500">
              No actionable orders remaining.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {queue.map((order, index) => (
                <button
                  key={order.id}
                  onClick={() => onSelect(order)}
                  className="flex w-full items-center gap-4 rounded-lg px-2 py-3 text-left hover:bg-slate-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-teal-700">
                      {order.reference}
                      <span className="ml-2 font-normal text-slate-700">
                        {order.customerName}
                      </span>
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {order.stage.replaceAll("_", " ")}
                      {" · "}
                      {getPriorityReason(order)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      Effective deadline
                    </p>

                    <p className="text-sm font-medium">
                      {getEffectiveDeadline(order)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {actionableCount > DAILY_CAPACITY && (
            <p className="mt-4 text-xs text-slate-500">
              {actionableCount - DAILY_CAPACITY} additional
              actionable orders are outside today&apos;s capacity.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h4 className="font-semibold text-amber-900">
            Blocked orders ({blocked.length})
          </h4>

          <p className="mt-1 text-xs leading-5 text-amber-800">
            These orders need follow-up before normal
            processing can resume.
          </p>

          {blocked.length === 0 && (
            <p className="mt-4 text-sm text-amber-800">
              No blocked orders.
            </p>
          )}

          <div className="mt-4 space-y-3">
            {blocked.map((order) => (
              <button
                key={order.id}
                onClick={() => onSelect(order)}
                className="w-full rounded-lg border border-amber-200 bg-white p-3 text-left hover:border-amber-500"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {order.reference}
                </p>

                <p className="text-xs text-slate-600">
                  {order.customerName}
                </p>

                <p className="mt-2 text-xs font-medium text-amber-800">
                  {order.holdReason ||
                    "Missing hold reason — investigate"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {getPriorityReason(order)}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

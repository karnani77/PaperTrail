
"use client";

import { useEffect, useState } from "react";
import type { Order } from "@/lib/types";
import { TODAY } from "@/lib/config";
import OrderPanel from "@/components/OrderPanel";
import PriorityQueue from "@/components/PriorityQueue";
import OperationsInsights from "@/components/OperationsInsights";
import { getDeadlineLabel } from "@/lib/dates";

const STAGES = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
  "ON_HOLD",
];

const STATUS_COLORS: Record<string, string> = {
  LATE: "bg-red-100 text-red-700",
  AT_RISK: "bg-amber-100 text-amber-700",
  ON_TRACK: "bg-emerald-100 text-emerald-700",
  COMPLETED: "bg-slate-100 text-slate-600",
};

function label(value: string) {
  return value.replaceAll("_", " ");
}

function displayDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function Home() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] =
  useState<Order | null>(null);

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/orders");

      if (!response.ok) {
        throw new Error("Unable to load orders.");
      }

      const data = await response.json();
      setOrders(data);
    } catch {
      setError("Unable to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }

useEffect(() => {
  let cancelled = false;

  async function fetchInitialOrders() {
    try {
      const response = await fetch("/api/orders");

      if (!response.ok) {
        throw new Error("Unable to load orders.");
      }

      const data = await response.json();

      if (!cancelled) {
        setOrders(data);
      }
    } catch {
      if (!cancelled) {
        setError("Unable to load orders. Please try again.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  fetchInitialOrders();

  return () => {
    cancelled = true;
  };
}, []);

  const filteredOrders = orders.filter((order) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      order.reference.toLowerCase().includes(query) ||
      order.customerName.toLowerCase().includes(query);

    const matchesStage =
      stage === "ALL" || order.stage === stage;

    const matchesStatus =
      status === "ALL" || order.deadlineStatus === status;

    return matchesSearch && matchesStage && matchesStatus;
  });

  const cards = [
    {
      title: "Total orders",
      count: orders.length,
      filter: "ALL",
      color: "text-slate-900",
    },
    {
      title: "Late",
      count: orders.filter(
        (o) => o.deadlineStatus === "LATE"
      ).length,
      filter: "LATE",
      color: "text-red-600",
    },
    {
      title: "At risk",
      count: orders.filter(
        (o) => o.deadlineStatus === "AT_RISK"
      ).length,
      filter: "AT_RISK",
      color: "text-amber-600",
    },
    {
      title: "On track",
      count: orders.filter(
        (o) => o.deadlineStatus === "ON_TRACK"
      ).length,
      filter: "ON_TRACK",
      color: "text-emerald-600",
    },
    {
      title: "Completed",
      count: orders.filter(
        (o) => o.deadlineStatus === "COMPLETED"
      ).length,
      filter: "COMPLETED",
      color: "text-slate-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-8 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Paper<span className="text-teal-600">Trail</span>
            </h1>
            <p className="text-xs text-slate-500">
              Document operations management
            </p>
          </div>

          <a
            href="/track"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Customer tracking
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-8 py-8">

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              Operations overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor deadlines and manage document orders.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm">
            Working date: <strong>{displayDate(TODAY)}</strong>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {cards.map((card) => (
            <button
              key={card.title}
              onClick={() => setStatus(card.filter)}
              className={`rounded-xl border bg-white p-5 text-left transition hover:border-teal-500 ${
                status === card.filter
                  ? "border-teal-600"
                  : "border-slate-200"
              }`}
            >
              <p className="text-sm text-slate-500">
                {card.title}
              </p>
              <p className={`mt-2 text-3xl font-bold ${card.color}`}>
                {loading ? "—" : card.count}
              </p>
            </button>
          ))}
        </div>
       {!loading && !error && (
  <>
    <OperationsInsights
      orders={orders}
      onSelect={setSelectedOrder}
      onStageSelect={(value) => {
        setStage(value);
        setStatus("ALL");
        setSearch("");
      }}
    />

    <PriorityQueue
      orders={orders}
      onSelect={setSelectedOrder}
    />
  </>
)}
        <section className="rounded-xl border border-slate-200 bg-white">

          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-semibold">All orders</h3>

            <div className="mt-4 flex flex-wrap gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference or customer..."
                className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-teal-600"
              />

              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">All stages</option>
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">All statuses</option>
                <option value="LATE">Late</option>
                <option value="AT_RISK">At risk</option>
                <option value="ON_TRACK">On track</option>
                <option value="COMPLETED">Completed</option>
              </select>

              <button
                onClick={() => {
                  setSearch("");
                  setStage("ALL");
                  setStatus("ALL");
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
              >
                Clear filters
              </button>
            </div>
          </div>

          {loading ? (
            <p className="p-12 text-center text-slate-500">
              Loading orders...
            </p>
          ) : error ? (
            <div className="p-10 text-center">
              <p className="text-red-600">{error}</p>
              <button
                onClick={loadOrders}
                className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-white"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {[
                      "Reference",
                      "Customer",
                      "Service",
                      "Stage",
                      "Due date",
                      "Needed by",
                      "Status",
                    ].map((heading) => (
                      <th key={heading} className="px-5 py-4 font-medium">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50">

                      <td className="px-5 py-4 font-semibold text-teal-700">
  <button
    onClick={() => setSelectedOrder(order)}
    className="hover:underline"
  >
    {order.reference}
  </button>
</td>

                      <td className="px-5 py-4">
                        {order.customerName}
                      </td>

                      <td className="px-5 py-4 text-xs">
                        {label(order.service)}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-md px-2 py-1 text-xs font-medium ${
                          order.stage === "ON_HOLD"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {label(order.stage)}
                        </span>

                        {order.stage === "ON_HOLD" && (
                          <p className="mt-1 max-w-[180px] whitespace-normal text-xs text-slate-500">
                            {order.holdReason || "Hold reason missing"}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
  {displayDate(order.dueDate)}

  <p
    className={`mt-1 text-xs font-medium ${
      order.deadlineStatus === "LATE"
        ? "text-red-600"
        : order.deadlineStatus === "AT_RISK"
        ? "text-amber-600"
        : order.deadlineStatus === "COMPLETED"
        ? "text-slate-500"
        : "text-emerald-600"
    }`}
  >
    {getDeadlineLabel(order.dueDate, order.stage)}
  </p>
</td>

                      <td className="px-5 py-4 text-slate-500">
                        {displayDate(order.neededBy)}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          STATUS_COLORS[order.deadlineStatus]
                        }`}>
                          {label(order.deadlineStatus)}
                        </span>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredOrders.length === 0 && (
                <p className="p-12 text-center text-slate-500">
                  No orders match your filters.
                </p>
              )}
            </div>
          )}

          <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
            Showing {filteredOrders.length} of {orders.length} orders
          </div>

        </section>
            </main>

      {selectedOrder && (
        <OrderPanel
          key={selectedOrder.reference}
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={loadOrders}
        />
      )}
    </div>
  );
}

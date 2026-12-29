
"use client";

import { useEffect, useState } from "react";
import type { Order, History } from "@/lib/types";

type Props = {
  order: Order;
  onClose: () => void;
  onUpdated: () => Promise<void>;
};

const NEXT_STAGE: Record<string, string> = {
  RECEIVED: "DOCS_CHECKED",
  DOCS_CHECKED: "SUBMITTED",
  SUBMITTED: "ISSUED",
  ISSUED: "DELIVERED",
};

function label(value: string) {
  return value.replaceAll("_", " ");
}

export default function OrderPanel({
  order,
  onClose,
  onUpdated,
}: Props) {
  const [current, setCurrent] = useState(order);
  const [changedBy, setChangedBy] = useState("");
  const [reason, setReason] = useState("");
  const [history, setHistory] = useState<History[]>([]);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(
        `/api/orders/${order.reference}/history`
      );

      if (!response.ok) {
        throw new Error();
      }

      setHistory(await response.json());
    } catch {
      setHistoryError("Unable to load audit history.");
    } finally {
      setHistoryLoading(false);
    }
  }

useEffect(() => {
  let cancelled = false;

  async function fetchInitialHistory() {
    try {
      const response = await fetch(
        `/api/orders/${order.reference}/history`
      );

      if (!response.ok) {
        throw new Error();
      }

      const data = await response.json();

      if (!cancelled) {
        setHistory(data);
      }
    } catch {
      if (!cancelled) {
        setHistoryError("Unable to load audit history.");
      }
    } finally {
      if (!cancelled) {
        setHistoryLoading(false);
      }
    }
  }

  fetchInitialHistory();

  return () => {
    cancelled = true;
  };
}, [order.reference]);

  async function updateOrder(action: string) {
    setError("");
    setSuccess("");

    if (!changedBy.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (action === "HOLD" && !reason.trim()) {
      setError("Please enter a hold reason.");
      return;
    }

    try {
      setBusy(true);

      const response = await fetch(
        `/api/orders/${current.reference}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action,
            changedBy,
            reason,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Update failed.");
      }

      setCurrent((previous) => ({
        ...previous,
        ...data,
      }));

      setReason("");
      setSuccess("Order updated successfully.");

      await Promise.all([
        loadHistory(),
        onUpdated(),
      ]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update order."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Manage ${current.reference}`}
        className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b bg-white p-6">
          <div>
            <p className="text-sm text-teal-700">
              Order management
            </p>
            <h2 className="text-2xl font-bold">
              {current.reference}
            </h2>
          </div>

          <button
            onClick={onClose}
            disabled={busy}
            aria-label="Close order panel"
            className="rounded-lg border px-4 py-2"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 p-6">
          <section className="rounded-xl border border-slate-200 p-5">
            <h3 className="mb-4 font-semibold">
              Order details
            </h3>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Customer</p>
                <p className="font-medium">
                  {current.customerName}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Service</p>
                <p>{label(current.service)}</p>
              </div>

              <div>
                <p className="text-slate-500">Current stage</p>
                <p className="font-semibold text-teal-700">
                  {label(current.stage)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Due date</p>
                <p>{current.dueDate}</p>
              </div>
            </div>

            {current.stage === "ON_HOLD" && (
              <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                <p>
                  Held from:{" "}
                  {label(current.heldFrom || "Unknown")}
                </p>
                <p>
                  Reason:{" "}
                  {current.holdReason ||
                    "Missing in imported data"}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 p-5">
            <h3 className="mb-4 font-semibold">
              Update order
            </h3>

            {current.stage === "DELIVERED" ? (
              <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                This order has been delivered.
                No further changes are allowed.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="staff-name"
                    className="mb-1 block text-sm font-medium"
                  >
                    Staff name
                  </label>

                  <input
                    id="staff-name"
                    value={changedBy}
                    onChange={(e) =>
                      setChangedBy(e.target.value)
                    }
                    placeholder="Enter your name"
                    disabled={busy}
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                  />
                </div>

                {current.stage === "ON_HOLD" ? (
                  <button
                    disabled={busy}
                    onClick={() => updateOrder("RESUME")}
                    className="w-full rounded-lg bg-teal-700 p-3 text-sm font-medium text-white"
                  >
                    Resume to{" "}
                    {label(current.heldFrom || "previous stage")}
                  </button>
                ) : (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => updateOrder("ADVANCE")}
                      className="w-full rounded-lg bg-teal-700 p-3 text-sm font-medium text-white"
                    >
                      Advance to{" "}
                      {label(NEXT_STAGE[current.stage])}
                    </button>

                    <div className="border-t border-slate-200 pt-4">
                      <label
                        htmlFor="hold-reason"
                        className="mb-1 block text-sm font-medium"
                      >
                        Hold reason
                      </label>

                      <textarea
                        id="hold-reason"
                        value={reason}
                        onChange={(e) =>
                          setReason(e.target.value)
                        }
                        disabled={busy}
                        placeholder="Why is this order blocked?"
                        rows={3}
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                      />

                      <button
                        disabled={busy}
                        onClick={() => updateOrder("HOLD")}
                        className="mt-2 w-full rounded-lg border border-amber-500 p-3 text-sm font-medium text-amber-700 hover:bg-amber-50"
                      >
                        Put order on hold
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {busy && (
              <p className="mt-3 text-sm text-slate-500">
                Updating order...
              </p>
            )}

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {success && (
              <p role="status" className="mt-3 text-sm text-emerald-700">
                {success}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 p-5">
            <h3 className="mb-4 font-semibold">
              Audit history
            </h3>

            {historyLoading ? (
              <p className="text-sm text-slate-500">
                Loading history...
              </p>
            ) : historyError ? (
              <div>
                <p className="text-sm text-red-600">
                  {historyError}
                </p>
                <button
                  onClick={loadHistory}
                  className="mt-2 text-sm text-teal-700 underline"
                >
                  Retry
                </button>
              </div>
            ) : history.length === 0 ? (
              <p className="text-sm text-slate-500">
                No changes recorded since import.
              </p>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="border-l-2 border-teal-500 pl-4"
                  >
                    <p className="text-sm font-semibold">
                      {label(item.previousStage)}
                      {" → "}
                      {label(item.newStage)}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      By {item.changedBy}
                    </p>

                    <p className="text-xs text-slate-500">
                      {new Date(
                        item.changedAt
                      ).toLocaleString()}
                    </p>

                    {item.reason && (
                      <p className="mt-2 text-sm">
                        Reason: {item.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

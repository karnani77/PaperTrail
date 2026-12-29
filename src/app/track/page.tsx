
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

type TrackingResult = {
  reference: string;
  service: string;
  stage: string;
  stageSince: string;
  message: string;
};

const STAGES = [
  { value: "RECEIVED", label: "Order received" },
  { value: "DOCS_CHECKED", label: "Documents verified" },
  { value: "SUBMITTED", label: "Application submitted" },
  { value: "ISSUED", label: "Document issued" },
  { value: "DELIVERED", label: "Order delivered" },
];

const SERVICES: Record<string, string> = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};

export default function TrackingPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] =
    useState<TrackingResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function trackOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reference,
          email,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to track order.");
      }

      setResult(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const currentIndex = STAGES.findIndex(
    (stage) => stage.value === result?.stage
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Paper<span className="text-teal-600">Trail</span>
            </h1>
            <p className="text-xs text-slate-500">
              Customer tracking
            </p>
          </div>

          <Link
            href="/"
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            Operations dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-12">

        <div className="mb-8 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-teal-700">
            Your documents, your peace of mind
          </p>

          <h2 className="text-4xl font-bold tracking-tight">
            Track your order
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Enter your order reference and registered email
            address to check the progress of your documents.
          </p>
        </div>

        <form
          onSubmit={trackOrder}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
        >
          <div>
            <label
              htmlFor="reference"
              className="mb-2 block text-sm font-medium"
            >
              Order reference
            </label>

            <input
              id="reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. PT-1003"
              required
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium"
            >
              Registered email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-700 p-3 font-medium text-white hover:bg-teal-800"
          >
            {loading ? "Finding your order..." : "Track order"}
          </button>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <p className="text-center text-xs text-slate-500">
            Both your reference and email are required
            to protect your order information.
          </p>
        </form>

        {result && (
          <section
            aria-live="polite"
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">
                  Order reference
                </p>

                <h3 className="text-2xl font-bold">
                  {result.reference}
                </h3>
              </div>

              <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm">
                {SERVICES[result.service]}
              </span>
            </div>

            <div className={`mt-5 rounded-xl p-4 ${
              result.stage === "ON_HOLD"
                ? "bg-amber-50 text-amber-800"
                : "bg-teal-50 text-teal-800"
            }`}>
              <p className="font-semibold">
                {result.stage === "ON_HOLD"
                  ? "Temporarily on hold"
                  : STAGES[currentIndex]?.label}
              </p>

              <p className="mt-1 text-sm">
                {result.message}
              </p>
            </div>

            {result.stage !== "ON_HOLD" && (
              <div className="mt-7">
                <h4 className="mb-5 text-sm font-semibold">
                  Order progress
                </h4>

                {STAGES.map((stage, index) => (
                  <div
                    key={stage.value}
                    className="flex gap-4"
                  >
                    <div className="flex flex-col items-center">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                        index <= currentIndex
                          ? "bg-teal-700 text-white"
                          : "bg-slate-100 text-slate-400"
                      }`}>
                        {index < currentIndex
                          ? "✓"
                          : index + 1}
                      </div>

                      {index !== STAGES.length - 1 && (
                        <div className={`h-9 w-0.5 ${
                          index < currentIndex
                            ? "bg-teal-600"
                            : "bg-slate-200"
                        }`} />
                      )}
                    </div>

                    <div className="pt-2">
                      <p className={`text-sm ${
                        index === currentIndex
                          ? "font-semibold text-teal-700"
                          : index < currentIndex
                            ? "text-slate-700"
                            : "text-slate-400"
                      }`}>
                        {stage.label}
                      </p>

                      {index === currentIndex && (
                        <p className="mt-1 text-xs text-teal-600">
                          Current stage
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-500">
              Current status since:{" "}
              {new Date(result.stageSince).toLocaleDateString(
                "en-GB",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }
              )}
            </div>
          </section>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          PaperTrail · Document tracking made simple
        </footer>
      </main>
    </div>
  );
}

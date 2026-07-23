"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DriveQrCard } from "@/components/DriveQrCard";
import { SiteHeader } from "@/components/SiteHeader";

type SignupRequest = {
  id: string;
  token: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact: string;
  vehicleInterest: string;
  preferredStartsAt: string | null;
  notes: string | null;
  status: "pending" | "approved" | "declined";
  customerId: string | null;
  appointmentId: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
};

function formatWhen(iso: string | null) {
  if (!iso) return "Flexible";
  return new Date(iso).toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function RequestsPage() {
  const [requests, setRequests] = useState<SignupRequest[]>([]);
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [approvedCustomerId, setApprovedCustomerId] = useState<string | null>(
    null
  );

  const load = useCallback(async () => {
    const qs = filter === "pending" ? "?status=pending" : "";
    const res = await fetch(`/api/easy-drive/signup${qs}`);
    if (!res.ok) return;
    const data = await res.json();
    setRequests(data.requests ?? []);
  }, [filter]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [load]);

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === "pending").length,
    [requests]
  );

  async function act(
    id: string,
    action: "approve" | "decline",
    startsAt?: string | null
  ) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/easy-drive/signup/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, startsAt, reviewedBy: "Floor advisor" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setMessage(
        action === "approve"
          ? `Approved ${data.request.firstName} — scan QR on Profiles or below to start.`
          : "Request declined."
      );
      if (action === "approve" && data.request?.customerId) {
        setApprovedCustomerId(data.request.customerId);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-kia-polar text-kia-midnight">
      <SiteHeader active="requests" />

      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-kia-light-gray pb-6">
          <p className="text-sm text-kia-dark-gray">Easy Drive</p>
          <h1 className="display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Requests
          </h1>
          <p className="mt-2 text-kia-dark-gray">
            Approve web signups. Once approved, their chat summary and drive log
            show up under Profiles and Coach.
          </p>
        </div>

        <div className="mt-6 flex gap-3 text-sm">
          <button
            type="button"
            onClick={() => setFilter("pending")}
            className={
              filter === "pending"
                ? "font-semibold text-kia-midnight"
                : "text-kia-dark-gray hover:text-kia-midnight"
            }
          >
            Pending{filter === "pending" ? ` (${pendingCount})` : ""}
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={
              filter === "all"
                ? "font-semibold text-kia-midnight"
                : "text-kia-dark-gray hover:text-kia-midnight"
            }
          >
            All
          </button>
        </div>

        {message && <p className="mt-4 text-sm text-kia-dark-gray">{message}</p>}
        {error && <p className="mt-4 text-sm text-kia-live-red">{error}</p>}

        {approvedCustomerId && (
          <div className="mt-6 max-w-xs">
            <DriveQrCard
              customerId={approvedCustomerId}
              title="Start Easy Drive"
              hint="Show this QR to the customer — scanning opens their Easy Drive."
            />
            <Link
              href="/profiles"
              className="mt-3 inline-block text-sm text-kia-dark-gray hover:text-kia-midnight"
            >
              Open on Profiles →
            </Link>
          </div>
        )}

        <ul className="mt-8 divide-y divide-kia-light-gray border-y border-kia-light-gray">
          {requests.length === 0 && (
            <li className="py-10 text-sm text-kia-dark-gray">
              No {filter === "pending" ? "pending " : ""}requests right now.
            </li>
          )}
          {requests.map((r) => (
            <li key={r.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="display text-lg font-semibold">
                    {r.firstName} {r.lastName}
                  </p>
                  <p className="mt-1 text-sm text-kia-dark-gray">
                    {r.vehicleInterest} · {formatWhen(r.preferredStartsAt)}
                  </p>
                  <p className="mt-1 text-sm text-kia-dark-gray">
                    {r.email} · {r.phone}
                  </p>
                  {r.notes && (
                    <p className="mt-2 text-sm text-kia-midnight">{r.notes}</p>
                  )}
                  <p className="mt-2 text-xs uppercase tracking-wide text-kia-medium-gray">
                    {r.status}
                    {r.customerId ? ` · ${r.customerId}` : ""}
                  </p>
                </div>

                <div className="flex flex-col items-stretch gap-2 sm:items-end">
                  {r.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          void act(r.id, "approve", r.preferredStartsAt)
                        }
                        className="kia-btn kia-btn-primary"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void act(r.id, "decline")}
                        className="kia-btn kia-btn-secondary"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {r.status === "approved" && r.customerId && (
                    <>
                      <Link
                        href={`/profiles`}
                        className="kia-btn kia-btn-secondary text-center"
                      >
                        Open Profiles
                      </Link>
                      <Link
                        href={`/assistant?customerId=${r.customerId}`}
                        className="text-sm text-kia-dark-gray hover:text-kia-midnight"
                      >
                        Open coach →
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import type { VehicleLibraryRecord } from "@/lib/vehicles/library";

function formatMsrp(n: number | null) {
  if (n == null) return null;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export default function LibraryPage() {
  const [vehicles, setVehicles] = useState<VehicleLibraryRecord[]>([]);
  const [url, setUrl] = useState("https://www.kia.com/us/en/telluride");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importingAll, setImportingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/library");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setVehicles(data.vehicles ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load library");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onImport(e: FormEvent) {
    e.preventDefault();
    setImporting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setMessage(`Saved ${data.vehicle.year} ${data.vehicle.name}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function onImportAll() {
    setImportingAll(true);
    setError(null);
    setMessage("Importing all Kia US models… this can take a minute.");
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ importAll: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      const failNote =
        data.failed?.length > 0 ? ` · ${data.failed.length} failed` : "";
      setMessage(`Imported ${data.imported?.length ?? 0} of ${data.total}${failNote}`);
      if (data.failed?.length) {
        setError(
          data.failed
            .map((f: { name: string; error: string }) => `${f.name}: ${f.error}`)
            .join(" · ")
        );
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import all failed");
      setMessage(null);
    } finally {
      setImportingAll(false);
    }
  }

  const busy = importing || importingAll;

  return (
    <div className="min-h-screen bg-kia-polar text-kia-midnight">
      <SiteHeader active="library" />

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-4xl font-bold tracking-tight">Library</h1>
            <p className="mt-2 max-w-xl text-kia-dark-gray">
              Kia US models with 360° spins for the floor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onImportAll()}
            disabled={busy}
            className="kia-btn kia-btn-primary shrink-0"
          >
            {importingAll ? "Importing all…" : "Import all Kia US"}
          </button>
        </div>

        <form onSubmit={onImport} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.kia.com/us/en/telluride"
            className="kia-input"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !url.trim()}
            className="kia-btn kia-btn-secondary shrink-0"
          >
            {importing ? "Importing…" : "Import one"}
          </button>
        </form>

        {message && <p className="mt-3 text-sm text-kia-dark-gray">{message}</p>}
        {error && <p className="mt-3 text-sm text-kia-live-red">{error}</p>}

        <div className="mt-12 border-t border-kia-light-gray pt-8">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="display text-xl font-semibold">
              Vehicles{vehicles.length ? ` · ${vehicles.length}` : ""}
            </h2>
            {loading && <span className="text-sm text-kia-medium-gray">Loading…</span>}
          </div>

          {vehicles.length === 0 && !loading ? (
            <p className="text-sm text-kia-dark-gray">No vehicles yet.</p>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((v) => (
                <li key={v.id}>
                  <Link href={`/library/${v.slug}`} className="group block">
                    <div className="aspect-[16/9] bg-kia-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          v.spinColors[0]?.profileUrl ||
                          v.heroImageUrl ||
                          v.spinColors[0]?.frameUrls?.[4] ||
                          ""
                        }
                        alt={`${v.year} ${v.name}`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="display text-lg font-semibold group-hover:text-kia-live-red">
                        {v.year} {v.name}
                      </p>
                      <p className="mt-0.5 text-sm text-kia-dark-gray">
                        {v.startingMsrp != null
                          ? `From ${formatMsrp(v.startingMsrp)}`
                          : `${v.spinColors.length} colors`}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

type QrPayload = {
  url: string;
  label: string;
  qrDataUrl: string;
  customerId?: string | null;
};

type DriveQrCardProps = {
  customerId?: string | null;
  /** signup = walk-up profile creation QR */
  kind?: "start" | "signup";
  title?: string;
  hint?: string;
};

export function DriveQrCard({
  customerId,
  kind = "start",
  title,
  hint,
}: DriveQrCardProps) {
  const [qr, setQr] = useState<QrPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError(null);
      const qs =
        kind === "signup" && !customerId
          ? "kind=signup"
          : `customerId=${encodeURIComponent(customerId || "")}`;
      try {
        const res = await fetch(`/api/easy-drive/qr?${qs}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "QR failed");
        if (!cancelled) setQr(data);
      } catch (err) {
        if (!cancelled) {
          setQr(null);
          setError(err instanceof Error ? err.message : "QR failed");
        }
      }
    }
    if (kind === "signup" || customerId) void load();
    return () => {
      cancelled = true;
    };
  }, [customerId, kind]);

  if (error) {
    return <p className="text-sm text-kia-live-red">{error}</p>;
  }
  if (!qr) {
    return <p className="text-sm text-kia-dark-gray">Generating QR…</p>;
  }

  return (
    <div className="border border-kia-light-gray bg-kia-surface px-4 py-4">
      <p className="text-xs uppercase tracking-wide text-kia-medium-gray">
        {title ?? qr.label}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qr.qrDataUrl}
        alt={qr.label}
        width={180}
        height={180}
        className="mt-3 bg-white"
      />
      <p className="mt-3 text-sm text-kia-dark-gray">
        {hint ??
          (kind === "signup"
            ? "Scan to create a profile and book an Easy Drive."
            : "Scan to start this customer’s Easy Drive.")}
      </p>
      <a
        href={qr.url}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block break-all text-xs text-kia-dark-gray hover:text-kia-midnight"
      >
        {qr.url}
      </a>
    </div>
  );
}

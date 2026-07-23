"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { DriveQrCard } from "@/components/DriveQrCard";
import { SiteHeader } from "@/components/SiteHeader";
import type {
  EasyDriveContent,
  EasyDriveSessionRecord,
} from "@/lib/easy-drive/types";
import { DEFAULT_EASY_DRIVE_CONTENT } from "@/lib/easy-drive/types";

type CustomerRow = {
  id: string;
  name: string;
  stage: string;
  interests: string[];
  driveStartUrl?: string;
};

type AppointmentRow = {
  id: string;
  type: string;
  startsAt: string;
  vehicleInterest?: string;
  status: string;
};

const PHASE_LABEL: Record<string, string> = {
  idle: "Waiting",
  intro: "Intro",
  discovery: "Discovery",
  questions: "Pre-drive Q&A",
  safety: "Safety",
  driving: "Driving",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function ProfilesPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [sessions, setSessions] = useState<EasyDriveSessionRecord[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [content, setContent] = useState<EasyDriveContent>(DEFAULT_EASY_DRIVE_CONTENT);
  const [contentDraft, setContentDraft] = useState<EasyDriveContent>(DEFAULT_EASY_DRIVE_CONTENT);
  const [savingContent, setSavingContent] = useState(false);
  const [controlText, setControlText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [demoSessionId, setDemoSessionId] = useState<string | null>(null);
  const [demoStep, setDemoStep] = useState(0);
  const [demoRunning, setDemoRunning] = useState(false);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [signupQrOpen, setSignupQrOpen] = useState(false);

  const loadCustomers = useCallback(async () => {
    const res = await fetch("/api/context");
    if (!res.ok) return;
    const data = await res.json();
    const rows = (data.customers ?? []) as CustomerRow[];
    setCustomers(rows);
    setSelectedCustomerId((prev) => prev ?? rows[0]?.id ?? null);
  }, []);

  const loadCustomerDetail = useCallback(async (customerId: string) => {
    const res = await fetch(`/api/context?customerId=${encodeURIComponent(customerId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setAppointments((data.appointments ?? []) as AppointmentRow[]);
  }, []);

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/easy-drive/sessions");
    if (!res.ok) return;
    const data = await res.json();
    setSessions(data.sessions ?? []);
  }, []);

  const loadContent = useCallback(async () => {
    const res = await fetch("/api/easy-drive/content");
    if (!res.ok) return;
    const data = await res.json();
    setContent(data.content);
    setContentDraft(data.content);
  }, []);

  useEffect(() => {
    void loadCustomers();
    void loadSessions();
    void loadContent();
  }, [loadCustomers, loadSessions, loadContent]);

  useEffect(() => {
    if (selectedCustomerId) void loadCustomerDetail(selectedCustomerId);
  }, [selectedCustomerId, loadCustomerDetail]);

  useEffect(() => {
    const t = setInterval(() => {
      void loadSessions();
    }, 2500);
    return () => clearInterval(t);
  }, [loadSessions]);

  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === "active"),
    [sessions]
  );

  const selectedSession = useMemo(() => {
    if (selectedSessionId) {
      return sessions.find((s) => s.id === selectedSessionId) ?? null;
    }
    if (selectedCustomerId) {
      return (
        activeSessions.find((s) => s.customerId === selectedCustomerId) ??
        sessions.find((s) => s.customerId === selectedCustomerId) ??
        null
      );
    }
    return activeSessions[0] ?? null;
  }, [sessions, selectedSessionId, selectedCustomerId, activeSessions]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const nextDriveAppt = useMemo(() => {
    return (
      appointments.find(
        (a) => a.type === "test_drive" && a.status === "scheduled"
      ) ?? null
    );
  }, [appointments]);

  async function saveContent(e: FormEvent) {
    e.preventDefault();
    setSavingContent(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/easy-drive/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: contentDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setContent(data.content);
      setContentDraft(data.content);
      setMessage("Easy Drive profile content saved — next drive will use it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingContent(false);
    }
  }

  async function sendControl(type: "nudge" | "say") {
    if (!selectedSession || !controlText.trim()) return;
    setError(null);
    try {
      const res = await fetch(`/api/easy-drive/sessions/${selectedSession.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, text: controlText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Control failed");
      setControlText("");
      setMessage("Sent to Easy Drive — client will pick it up on the next poll.");
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Control failed");
    }
  }

  async function runDemoStep(nextStep: number, sessionId?: string) {
    const res = await fetch("/api/easy-drive/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: selectedCustomerId ?? "cust_1001",
        step: nextStep,
        sessionId,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Demo failed");
    setDemoSessionId(data.sessionId);
    setDemoStep(data.step);
    setSelectedSessionId(data.sessionId);
    await loadSessions();
    return data as { done: boolean; sessionId: string; step: number };
  }

  async function startDemoDrive() {
    setDemoRunning(true);
    setError(null);
    setMessage("Simulating live Easy Drive feedback…");
    try {
      let sid: string | undefined;
      for (let step = 0; step < 9; step++) {
        const data = await runDemoStep(step, sid);
        sid = data.sessionId;
        if (data.done) break;
        await new Promise((r) => setTimeout(r, 1800));
      }
      setMessage("Demo drive complete — feed mirrored to this profile.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo failed");
    } finally {
      setDemoRunning(false);
    }
  }

  return (
    <div className="min-h-screen bg-kia-polar text-kia-midnight">
      <SiteHeader active="profiles" />

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-kia-light-gray pb-6">
          <div>
            <h1 className="display text-3xl font-bold tracking-tight sm:text-4xl">
              Profiles
            </h1>
            <p className="mt-2 max-w-xl text-kia-dark-gray">
              Follow Easy Drive as it happens. Show the start QR on a booked
              profile — scan opens the drive on their phone.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSignupQrOpen((v) => !v)}
              className="kia-btn kia-btn-secondary shrink-0"
            >
              {signupQrOpen ? "Hide signup QR" : "Signup QR"}
            </button>
            <button
              type="button"
              disabled={demoRunning}
              onClick={() => void startDemoDrive()}
              className="kia-btn kia-btn-secondary shrink-0"
            >
              {demoRunning ? "Demo running…" : "Simulate live drive"}
            </button>
          </div>
        </div>

        {signupQrOpen && (
          <div className="mt-6 max-w-xs">
            <DriveQrCard
              kind="signup"
              title="Create profile"
              hint="Customers scan this to book an Easy Drive and create their profile."
            />
          </div>
        )}

        {message && <p className="mt-4 text-sm text-kia-dark-gray">{message}</p>}
        {error && <p className="mt-4 text-sm text-kia-live-red">{error}</p>}

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr_280px]">
          {/* Users */}
          <section>
            <h2 className="text-xs uppercase tracking-wide text-kia-medium-gray">
              Users
            </h2>
            <ul className="mt-3 divide-y divide-kia-light-gray border-y border-kia-light-gray">
              {customers.map((c) => {
                const live = activeSessions.find((s) => s.customerId === c.id);
                const selected = selectedCustomerId === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomerId(c.id);
                        setSelectedSessionId(live?.id ?? null);
                      }}
                      className={`flex w-full flex-col items-start gap-0.5 py-3 text-left transition-colors ${
                        selected ? "bg-kia-surface" : "hover:bg-kia-surface/70"
                      }`}
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs capitalize text-kia-dark-gray">
                        {c.stage.replaceAll("_", " ")}
                        {live ? " · live" : ""}
                      </span>
                      {live && (
                        <span className="mt-1 text-xs font-semibold text-kia-live-red">
                          Easy Drive · {PHASE_LABEL[live.phase] ?? live.phase}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            {activeSessions.some((s) => !s.customerId) && (
              <div className="mt-6">
                <h2 className="text-xs uppercase tracking-wide text-kia-medium-gray">
                  Guest drives
                </h2>
                <ul className="mt-2 space-y-1">
                  {activeSessions
                    .filter((s) => !s.customerId)
                    .map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerId(null);
                            setSelectedSessionId(s.id);
                          }}
                          className="w-full py-2 text-left text-sm hover:bg-kia-surface"
                        >
                          {s.guestName || "Guest"} · {s.vehicle}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {/* Live feedback */}
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-xl font-semibold">
                {selectedCustomer?.name ??
                  selectedSession?.guestName ??
                  "Select a user"}
              </h2>
              {selectedCustomer && (
                <Link
                  href={`/assistant?customerId=${selectedCustomer.id}`}
                  className="text-sm text-kia-dark-gray hover:text-kia-midnight"
                >
                  Open coach
                </Link>
              )}
            </div>

            {!selectedSession ? (
              <div className="mt-6 space-y-6">
                {selectedCustomer && (
                  <DriveQrCard
                    customerId={selectedCustomer.id}
                    title="Start Easy Drive"
                    hint="Hand this QR to the customer — scanning opens their booked Easy Drive."
                  />
                )}
                {nextDriveAppt && (
                  <div className="border border-kia-light-gray px-4 py-3 text-sm">
                    <p className="text-xs uppercase tracking-wide text-kia-medium-gray">
                      Booked test drive
                    </p>
                    <p className="mt-1 font-medium text-kia-midnight">
                      {nextDriveAppt.vehicleInterest ?? "EV6"} ·{" "}
                      {new Date(nextDriveAppt.startsAt).toLocaleString([], {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="mt-1 capitalize text-kia-dark-gray">
                      {nextDriveAppt.status.replaceAll("_", " ")}
                    </p>
                  </div>
                )}
                <div className="border border-dashed border-kia-light-gray px-5 py-8 text-sm text-kia-dark-gray">
                  No Easy Drive in progress yet. Scan the QR to start, or run{" "}
                  <span className="font-medium">Simulate live drive</span>.
                </div>
              </div>
            ) : (
              <div className="mt-6">
                {selectedCustomer && (
                  <div className="mb-6 max-w-xs">
                    <DriveQrCard
                      customerId={selectedCustomer.id}
                      title="Start / resume QR"
                      hint="Customer can re-scan if they need to reopen Easy Drive."
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      selectedSession.status === "active"
                        ? "text-kia-live-red"
                        : "text-kia-dark-gray"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selectedSession.status === "active"
                          ? "bg-kia-live-red"
                          : "bg-kia-medium-gray"
                      }`}
                    />
                    {selectedSession.status === "active" ? "Live" : "Ended"}
                  </span>
                  <span className="text-kia-dark-gray">
                    {PHASE_LABEL[selectedSession.phase] ?? selectedSession.phase}
                  </span>
                  <span className="text-kia-dark-gray">· {selectedSession.vehicle}</span>
                  {selectedSession.driveMode && (
                    <span className="text-kia-dark-gray">
                      · route {selectedSession.driveMode}
                    </span>
                  )}
                </div>

                {selectedSession.discovery && (
                  <div className="mt-4 text-sm text-kia-dark-gray">
                    {selectedSession.discovery.competitorLabel && (
                      <p>Vs {selectedSession.discovery.competitorLabel}</p>
                    )}
                    {selectedSession.discovery.mentionsLease && <p>Lease interest noted</p>}
                  </div>
                )}

                {selectedSession.summary && (
                  <div className="mt-4 border border-kia-light-gray bg-kia-surface px-4 py-3 text-sm whitespace-pre-wrap text-kia-midnight">
                    <p className="mb-2 text-xs uppercase tracking-wide text-kia-medium-gray">
                      Session summary
                    </p>
                    {selectedSession.summary}
                  </div>
                )}

                <ol className="mt-6 max-h-[28rem] space-y-0 overflow-y-auto border-y border-kia-light-gray">
                  {selectedSession.feed.map((e) => (
                    <li
                      key={e.id}
                      className="flex gap-4 border-b border-kia-light-gray py-3 last:border-b-0"
                    >
                      <span className="w-16 shrink-0 text-xs text-kia-medium-gray">
                        {formatTime(e.at)}
                      </span>
                      <div>
                        <p className="text-sm leading-snug">{e.label}</p>
                        <p className="mt-0.5 text-xs capitalize text-kia-medium-gray">
                          {e.kind}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {selectedSession.status === "active" && (
                  <div className="mt-6">
                    <p className="text-xs text-kia-medium-gray">Send to drive</p>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={controlText}
                        onChange={(e) => setControlText(e.target.value)}
                        placeholder="e.g. Mention home Level 2 charging"
                        className="kia-input !py-2"
                      />
                      <button
                        type="button"
                        className="kia-btn kia-btn-primary shrink-0 !py-2"
                        onClick={() => void sendControl("nudge")}
                        disabled={!controlText.trim()}
                      >
                        Nudge
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Content control — profile section */}
          <section>
            <h2 className="display text-lg font-semibold">Test drive content</h2>
            <p className="mt-1 text-sm text-kia-dark-gray">
              Profile section — used by Easy Drive on welcome / discovery.
            </p>

            <form onSubmit={saveContent} className="mt-4 space-y-4">
              <label className="block">
                <span className="text-xs text-kia-medium-gray">Dealership label</span>
                <input
                  className="kia-input mt-1 !py-2"
                  value={contentDraft.profile.dealershipLabel}
                  onChange={(e) =>
                    setContentDraft({
                      ...contentDraft,
                      profile: {
                        ...contentDraft.profile,
                        dealershipLabel: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-xs text-kia-medium-gray">Welcome line</span>
                <textarea
                  className="kia-input mt-1 min-h-[72px] !py-2"
                  value={contentDraft.profile.welcomeLine}
                  onChange={(e) =>
                    setContentDraft({
                      ...contentDraft,
                      profile: {
                        ...contentDraft.profile,
                        welcomeLine: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-xs text-kia-medium-gray">EV6 interest question</span>
                <input
                  className="kia-input mt-1 !py-2"
                  value={contentDraft.profile.discoveryEv6Prompt}
                  onChange={(e) =>
                    setContentDraft({
                      ...contentDraft,
                      profile: {
                        ...contentDraft.profile,
                        discoveryEv6Prompt: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-xs text-kia-medium-gray">Other vehicles question</span>
                <input
                  className="kia-input mt-1 !py-2"
                  value={contentDraft.profile.discoveryOtherPrompt}
                  onChange={(e) =>
                    setContentDraft({
                      ...contentDraft,
                      profile: {
                        ...contentDraft.profile,
                        discoveryOtherPrompt: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <button
                type="submit"
                disabled={savingContent}
                className="kia-btn kia-btn-primary w-full"
              >
                {savingContent ? "Saving…" : "Save profile content"}
              </button>
              {JSON.stringify(content) !== JSON.stringify(contentDraft) && (
                <p className="text-xs text-kia-medium-gray">Unsaved changes</p>
              )}
            </form>
          </section>
        </div>

        {demoSessionId && (
          <p className="mt-8 text-xs text-kia-medium-gray">
            Demo session {demoSessionId} · step {demoStep + 1}
          </p>
        )}
      </main>
    </div>
  );
}

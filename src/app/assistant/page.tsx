"use client";

import { SiteHeader } from "@/components/SiteHeader";
import { FormEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

type ContextPayload = {
  customers: Array<{ id: string; name: string; stage: string }>;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    stage: string;
    interests: string[];
    competitors: string[];
    signals: string[];
    assignedAdvisor: string;
  };
  cdp: { engagementScore: number; propensityToBuy: number } | null;
  deals: Array<{
    stockNumber: string;
    structure: string;
    monthlyPaymentEstimate?: number;
    nextAction: string;
  }>;
};

type ChatTurn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: Array<{ name: string; resultSummary: string }>;
};

const QUICK = [
  { label: "Walk-up brief", prompt: "Give me a 30-second walk-up brief for this customer." },
  { label: "Teaching cue", prompt: "Teach me the best next lot moment for this customer." },
  { label: "Match stock", prompt: "Which inventory unit should I put them in and why?" },
  { label: "Draft SMS", prompt: "Draft a short follow-up SMS for this customer." },
];

function AssistantInner() {
  const searchParams = useSearchParams();
  const urlCustomerId = searchParams.get("customerId");
  const [context, setContext] = useState<ContextPayload | null>(null);
  const [customerId, setCustomerId] = useState(urlCustomerId ?? "cust_1001");
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (urlCustomerId) {
      setCustomerId(urlCustomerId);
      setMessages([]);
    }
  }, [urlCustomerId]);

  const loadContext = useCallback(async (id: string) => {
    const res = await fetch(`/api/context?customerId=${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error("Could not load customer");
    const data = (await res.json()) as ContextPayload;
    setContext(data);
    setCustomerId(data.customer.id);
  }, []);

  useEffect(() => {
    loadContext(customerId).catch((e) => setError(String(e)));
  }, [customerId, loadContext]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const nextMove = useMemo(() => {
    const c = context?.customer;
    const deal = context?.deals?.[0];
    if (!c) return "Select a customer";
    if (c.stage === "test_drive") return deal?.nextAction ?? "Debrief while the drive is warm";
    if (c.stage === "negotiation") return deal?.nextAction ?? "Solve the number, then ask";
    if (c.stage === "consideration") return "Get them on the lot";
    return c.signals[0] ?? "Advance one stage";
  }, [context]);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = { id: `u_${Date.now()}`, role: "user", content: trimmed };
    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const history = [...messages, userTurn].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, customerId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat failed");

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: data.reply,
          tools: data.tools,
        },
      ]);
      await loadContext(customerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void sendPrompt(input);
  }

  const customer = context?.customer;
  const cdp = context?.cdp;

  return (
    <div className="flex min-h-screen flex-col bg-kia-polar text-kia-midnight">
      <SiteHeader
        active="coach"
        trailing={
          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setMessages([]);
            }}
            className="kia-input max-w-[200px] !py-1.5"
            aria-label="Customer"
          >
            {(context?.customers ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="mx-auto grid w-full max-w-6xl flex-1 lg:grid-cols-[240px_1fr]">
        <aside className="border-b border-kia-light-gray px-5 py-6 lg:border-b-0 lg:border-r">
          {customer ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-kia-medium-gray">With you</p>
                <h2 className="display mt-1 text-xl font-bold">
                  {customer.firstName} {customer.lastName}
                </h2>
                <p className="mt-1 text-sm capitalize text-kia-dark-gray">
                  {customer.stage.replaceAll("_", " ")}
                  {cdp ? ` · ${Math.round(cdp.propensityToBuy * 100)}%` : ""}
                </p>
              </div>

              <div>
                <p className="text-xs text-kia-medium-gray">Next move</p>
                <p className="mt-1 text-sm leading-snug">{nextMove}</p>
              </div>

              {customer.signals.length > 0 && (
                <div>
                  <p className="text-xs text-kia-medium-gray">Signals</p>
                  <ul className="mt-2 space-y-2">
                    {customer.signals.slice(0, 4).map((s) => (
                      <li key={s} className="text-sm leading-snug text-kia-dark-gray">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {customer.competitors.length > 0 && (
                <div>
                  <p className="text-xs text-kia-medium-gray">Vs</p>
                  <p className="mt-1 text-sm text-kia-dark-gray">
                    {customer.competitors.join(", ")}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-kia-medium-gray">Loading…</p>
          )}
        </aside>

        <section className="flex min-h-[70vh] flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-8">
            {messages.length === 0 && (
              <div className="max-w-xl pt-4">
                <h2 className="display text-3xl font-bold tracking-tight">How can I help?</h2>
                <p className="mt-2 text-kia-dark-gray">
                  Ask for a brief, a teaching cue, stock match, or outreach draft.
                </p>
                <div className="mt-8 flex flex-wrap gap-2">
                  {QUICK.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => void sendPrompt(q.prompt)}
                      disabled={loading}
                      className="kia-btn kia-btn-secondary !py-2"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={`max-w-2xl ${m.role === "user" ? "ml-auto" : ""}`}>
                <div
                  className={`whitespace-pre-wrap px-4 py-3 text-[15px] leading-relaxed ${
                    m.role === "user"
                      ? "bg-kia-midnight text-kia-polar"
                      : "bg-kia-surface text-kia-midnight"
                  }`}
                >
                  {m.content}
                </div>
                {m.tools && m.tools.length > 0 && (
                  <p className="mt-1.5 text-xs text-kia-medium-gray">
                    {m.tools.map((t) => t.resultSummary).join(" · ")}
                  </p>
                )}
              </div>
            ))}

            {loading && <p className="text-sm text-kia-medium-gray">Thinking…</p>}
            {error && <p className="text-sm text-kia-live-red">{error}</p>}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={onSubmit}
            className="border-t border-kia-light-gray px-5 py-4 sm:px-8"
          >
            <div className="flex max-w-2xl gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything…"
                className="kia-input"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="kia-btn kia-btn-primary shrink-0"
              >
                Ask
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-kia-polar text-sm text-kia-medium-gray">
          Loading…
        </div>
      }
    >
      <AssistantInner />
    </Suspense>
  );
}

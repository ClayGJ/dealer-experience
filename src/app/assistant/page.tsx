"use client";

import { KiaLogo } from "@/components/KiaLogo";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

type ContextPayload = {
  dealership: { name: string; locationLabel: string; address: string };
  customers: Array<{
    id: string;
    name: string;
    stage: string;
    interests: string[];
  }>;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    stage: string;
    interests: string[];
    competitors: string[];
    signals: string[];
    preferredContact: string;
    assignedAdvisor: string;
    notes: string[];
    phone: string;
    email: string;
  };
  cdp: {
    engagementScore: number;
    propensityToBuy: number;
    channels: Array<{ channel: string; events: number }>;
    traits: Record<string, string | number | boolean>;
  } | null;
  deals: Array<{
    dealId: string;
    stockNumber: string;
    status: string;
    structure: string;
    monthlyPaymentEstimate?: number;
    nextAction: string;
  }>;
  activities: Array<{
    id: string;
    type: string;
    subject: string;
    body: string;
    createdAt: string;
  }>;
  appointments: Array<{
    id: string;
    type: string;
    startsAt: string;
    vehicleInterest?: string;
    status: string;
  }>;
};

type ChatTurn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
    resultSummary: string;
  }>;
  mode?: string;
};

type Play = {
  id: string;
  label: string;
  why: string;
  prompt: string;
};

function playsForCustomer(ctx: ContextPayload | null): Play[] {
  if (!ctx?.customer) return [];
  const c = ctx.customer;
  const name = c.firstName;
  const interest = c.interests[0] ?? "Kia";
  const competitor = c.competitors[0];

  const base: Play[] = [
    {
      id: "brief",
      label: "30-second walk-up brief",
      why: "What to open with before you say hello",
      prompt: `Give me a 30-second walk-up brief for ${name}. What should I say first, what should I avoid, and what’s the one question that unlocks the visit?`,
    },
    {
      id: "teach",
      label: "Teach me the next moment",
      why: "On-lot coaching — one cue, then silence",
      prompt: `I’m with ${name} on a ${interest} experience. Teach me the best next moment (highway, regen, charging, or ownership) and exact words to use.`,
    },
    {
      id: "stock",
      label: "Match them to stock",
      why: "Which unit earns the desk conversation",
      prompt: `Based on ${name}’s signals and interests, which inventory unit should I put them in and why? Keep it salesperson-practical.`,
    },
    {
      id: "sms",
      label: "Draft the follow-up SMS",
      why: "Strike while the conversation is warm",
      prompt: `Draft a short SMS for ${name} that advances the deal without sounding pushy. Goal: follow_up after today’s conversation.`,
    },
  ];

  if (c.stage === "test_drive" || c.signals.some((s) => /easy drive|lease|model y/i.test(s))) {
    base.unshift({
      id: "convert",
      label: "Conversion play after the drive",
      why: "Turn Easy Drive heat into a next step",
      prompt: `Build my conversion play for ${name} right after Easy Drive. Include what to say at the desk, how to handle ${competitor ?? "cross-shopping"}, and the single best next action.`,
    });
  }

  if (c.stage === "negotiation") {
    base.unshift({
      id: "desk",
      label: "Desk close assist",
      why: "Payments, trade, and the ask",
      prompt: `Help me close at the desk with ${name}. Use deal status, trade context, and objections. Give me a tight talk track and the ask.`,
    });
  }

  if (c.stage === "consideration") {
    base.unshift({
      id: "book",
      label: "Get the appointment",
      why: "Move consideration onto the lot",
      prompt: `Help me book ${name} for a test drive. They’re in consideration on ${interest}. Give me a call/SMS opener and how to lock a time.`,
    });
  }

  return base.slice(0, 5);
}

function recommendedMove(ctx: ContextPayload | null): { title: string; detail: string } {
  if (!ctx?.customer) {
    return { title: "Pick a customer", detail: "Select who’s on the floor with you." };
  }
  const { customer, cdp, deals } = ctx;
  const propensity = cdp ? Math.round(cdp.propensityToBuy * 100) : null;
  const deal = deals[0];

  if (customer.stage === "test_drive") {
    return {
      title: "Debrief while the drive is warm",
      detail: deal
        ? `${deal.nextAction}${propensity ? ` · Propensity ${propensity}%` : ""}`
        : "Mirror what they loved, then propose one clear next step.",
    };
  }
  if (customer.stage === "negotiation") {
    return {
      title: "Solve the number, then ask",
      detail: deal?.nextAction ?? "Bring trade + payment options; don’t stall in feature talk.",
    };
  }
  if (customer.stage === "consideration") {
    return {
      title: "Get them on the lot",
      detail: `Book a drive on ${customer.interests[0] ?? "their interest"} — consideration dies in the inbox.`,
    };
  }
  return {
    title: "Advance one stage",
    detail: customer.notes[0] ?? "Ask the assistant for a play tailored to this stage.",
  };
}

const JOBS = [
  {
    id: "engage",
    title: "Engage",
    blurb: "Walk-up openers & rapport",
    prompt:
      "Coach me on how to engage this customer in the first two minutes. Give me an opener and one discovery question.",
  },
  {
    id: "teach",
    title: "Teach",
    blurb: "Feature moments that stick",
    prompt:
      "What’s the highest-converting teaching moment for this customer’s vehicle interest right now? Give exact coach script.",
  },
  {
    id: "match",
    title: "Match",
    blurb: "Right unit from DMS",
    prompt:
      "Match this customer to the best inventory we have. Explain why in salesperson language.",
  },
  {
    id: "close",
    title: "Close",
    blurb: "Next ask & follow-up",
    prompt:
      "Help me close or advance: desk ask, SMS draft, or appointment — pick the strongest move for this stage.",
  },
] as const;

export default function AssistantPage() {
  const [context, setContext] = useState<ContextPayload | null>(null);
  const [customerId, setCustomerId] = useState("cust_1001");
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadContext = useCallback(async (id: string) => {
    const res = await fetch(`/api/context?customerId=${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error("Failed to load customer context");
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

  const plays = useMemo(() => playsForCustomer(context), [context]);
  const move = useMemo(() => recommendedMove(context), [context]);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: "user",
      content: trimmed,
    };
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
          mode: data.mode,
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
  const advisor = customer?.assignedAdvisor?.split(" ")[0] ?? "Advisor";

  return (
    <div className="min-h-screen bg-kia-surface text-kia-midnight">
      <header className="sticky top-0 z-20 border-b border-kia-midnight/10 bg-kia-polar/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <KiaLogo variant="midnight" className="shrink-0" withWordmark={false} />
            <span className="hidden h-4 w-px bg-kia-light-gray sm:block" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold sm:text-base">
                {advisor}&apos;s floor coach
              </p>
              <p className="hidden text-xs text-kia-midnight/45 sm:block">
                Kia floor coach · CDP · DMS · CRM
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <label className="sr-only" htmlFor="customer">
              Who&apos;s with you
            </label>
            <select
              id="customer"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setMessages([]);
              }}
              className="max-w-[160px] border border-kia-light-gray bg-kia-polar px-3 py-1.5 text-sm outline-none focus:border-kia-midnight sm:max-w-[220px]"
            >
              {(context?.customers ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[300px_minmax(0,1fr)_300px]">
        {/* Left: who's with you */}
        <aside className="border-b border-kia-light-gray bg-kia-polar lg:min-h-[calc(100vh-61px)] lg:border-b-0 lg:border-r">
          <div className="p-5">
            {customer ? (
              <>
                <p className="kia-label text-kia-medium-gray">
                  On the floor with you
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-kia-display)] text-2xl font-bold tracking-tight">
                  {customer.firstName} {customer.lastName}
                </h2>
                <p className="mt-1 text-sm capitalize text-kia-midnight/50">
                  {customer.stage.replaceAll("_", " ")}
                  {cdp ? ` · ${Math.round(cdp.propensityToBuy * 100)}% buy propensity` : ""}
                </p>

                <div className="mt-5 border border-kia-midnight bg-kia-midnight px-4 py-4 text-kia-polar">
                  <p className="kia-label text-kia-live-red">
                    Recommended move
                  </p>
                  <p className="mt-2 font-[family-name:var(--font-kia-display)] text-lg font-bold leading-snug">
                    {move.title}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{move.detail}</p>
                  {plays[0] && (
                    <button
                      type="button"
                      onClick={() => void sendPrompt(plays[0].prompt)}
                      disabled={loading}
                      className="kia-btn kia-btn-primary mt-4 w-full py-2.5 text-sm disabled:opacity-50"
                    >
                      Run top play
                    </button>
                  )}
                </div>

                {cdp && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Stat label="Engagement" value={String(cdp.engagementScore)} />
                    <Stat
                      label="Channels"
                      value={String(cdp.channels.length)}
                    />
                  </div>
                )}

                <div className="mt-6">
                  <p className="kia-label text-kia-medium-gray">
                    Talking points
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {customer.signals.map((s) => (
                      <li
                        key={s}
                        className="border-l-2 border-kia-live-red pl-3 text-sm leading-snug text-kia-midnight/80"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <p className="kia-label text-kia-medium-gray">
                    Watch-outs
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {customer.competitors.map((item) => (
                      <span
                        key={item}
                        className="border border-kia-light-gray bg-kia-surface px-2.5 py-1 text-xs font-medium text-kia-midnight"
                      >
                        vs {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6">
                  <p className="kia-label text-kia-medium-gray">
                    They care about
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {customer.interests.map((item) => (
                      <span
                        key={item}
                        className="bg-kia-surface px-2.5 py-1 text-xs font-medium text-kia-midnight"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {context!.deals[0] && (
                  <div className="mt-6 border-t border-kia-midnight/10 pt-5">
                    <p className="kia-label text-kia-medium-gray">
                      Live deal
                    </p>
                    <p className="mt-2 text-sm font-semibold">
                      {context!.deals[0].stockNumber} · {context!.deals[0].structure}
                    </p>
                    {context!.deals[0].monthlyPaymentEstimate != null && (
                      <p className="mt-1 text-kia-live-red">
                        ~${context!.deals[0].monthlyPaymentEstimate}/mo est.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-kia-midnight/45">Loading floor context…</p>
            )}
          </div>
        </aside>

        {/* Center: coach */}
        <section className="flex min-h-[65vh] flex-col lg:min-h-[calc(100vh-61px)]">
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-7">
            {messages.length === 0 && (
              <div className="mx-auto max-w-2xl">
                <p className="kia-label text-kia-medium-gray">
                  Your AI sales partner
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-kia-display)] text-3xl font-bold tracking-tight sm:text-4xl">
                  What do you need{" "}
                  <span className="text-kia-live-red">right now</span>?
                </h2>
                <p className="mt-3 max-w-lg text-kia-midnight/55">
                  Tap a job. The coach pulls CDP, DMS, CRM, vehicle facts, and teaching
                  scripts — then answers like a floor manager whispering in your ear.
                </p>

                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {JOBS.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => void sendPrompt(job.prompt)}
                      disabled={loading}
                      className="group border border-kia-light-gray bg-kia-polar p-4 text-left transition hover:border-kia-live-red disabled:opacity-50"
                    >
                      <p className="font-[family-name:var(--font-kia-display)] text-lg font-bold group-hover:text-kia-live-red">
                        {job.title}
                      </p>
                      <p className="mt-1 text-sm text-kia-midnight/50">{job.blurb}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`mx-auto max-w-2xl ${m.role === "user" ? "text-right" : ""}`}
              >
                {m.role === "assistant" && (
                  <p className="mb-1.5 text-left kia-label text-kia-medium-gray">
                    Floor coach
                  </p>
                )}
                <div
                  className={`inline-block max-w-full px-4 py-3 text-left text-[15px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-kia-midnight text-kia-polar"
                      : "border border-kia-light-gray bg-kia-polar text-kia-midnight"
                  }`}
                >
                  {m.content}
                </div>
                {m.tools && m.tools.length > 0 && (
                  <div className="mt-2 flex flex-wrap justify-start gap-1.5">
                    {m.tools.map((t) => (
                      <span
                        key={t.id}
                        className="tool-row-enter inline-flex items-center gap-1.5 border border-kia-light-gray bg-kia-surface px-2.5 py-1 text-[11px] font-medium text-kia-dark-gray"
                        title={JSON.stringify(t.args)}
                      >
                        <span className="h-1.5 w-1.5 rounded-sm bg-kia-live-red" />
                        {humanToolName(t.name)}
                        <span className="text-kia-midnight/35">· {t.resultSummary}</span>
                      </span>
                    ))}
                  </div>
                )}
                {m.mode === "demo" && (
                  <p className="mt-1 text-left text-[11px] text-kia-midnight/35">
                    Demo mode — add OPENAI_API_KEY for full coaching
                  </p>
                )}
              </div>
            ))}

            {loading && (
              <div className="mx-auto flex max-w-2xl items-center gap-2 text-sm text-kia-midnight/45">
                <span className="coach-dot h-2 w-2 rounded-sm bg-kia-live-red" />
                Pulling customer intel and coaching cues…
              </div>
            )}
            {error && (
              <div className="mx-auto max-w-2xl text-sm text-kia-live-red">{error}</div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={onSubmit}
            className="border-t border-kia-light-gray bg-kia-polar/95 px-4 py-4 backdrop-blur sm:px-7"
          >
            <div className="mx-auto flex max-w-2xl gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask like you’re on the lot — “What do I say about charging?”"
                className="flex-1 border border-kia-light-gray bg-kia-polar px-4 py-3 text-sm outline-none focus:border-kia-midnight"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="kia-btn kia-btn-primary px-5 py-3 text-sm disabled:opacity-40"
              >
                Ask
              </button>
            </div>
          </form>
        </section>

        {/* Right: plays + recent */}
        <aside className="border-t border-kia-midnight/10 bg-kia-midnight text-white lg:min-h-[calc(100vh-61px)] lg:border-t-0 lg:border-l lg:border-white/10">
          <div className="p-5">
            <p className="kia-label text-kia-medium-gray">
              Plays for this visit
            </p>
            <p className="mt-2 text-sm text-white/55">
              One tap = coach runs the tools and gives you the line.
            </p>

            <ul className="mt-5 space-y-2">
              {plays.map((play, i) => (
                <li key={play.id}>
                  <button
                    type="button"
                    onClick={() => void sendPrompt(play.prompt)}
                    disabled={loading}
                    className="w-full border border-white/15 bg-kia-polar/[0.04] px-3.5 py-3 text-left transition hover:border-kia-live-red hover:bg-kia-polar/[0.07] disabled:opacity-50"
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{play.label}</span>
                      {i === 0 && (
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-kia-afternoon">
                          Best now
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-snug text-white/45">
                      {play.why}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <p className="mt-8 kia-label text-kia-medium-gray">
              Recent activity
            </p>
            <ul className="mt-4 space-y-4">
              {(context?.activities ?? []).slice(0, 4).map((a) => (
                <li key={a.id}>
                  <p className="kia-label text-kia-live-red">
                    {a.type}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-snug">{a.subject}</p>
                </li>
              ))}
            </ul>

            {(context?.appointments ?? []).length > 0 && (
              <>
                <p className="mt-8 kia-label text-kia-medium-gray">
                  Upcoming
                </p>
                <ul className="mt-3 space-y-3">
                  {context!.appointments.map((a) => (
                    <li key={a.id} className="text-sm">
                      <p className="font-medium capitalize">
                        {a.type.replaceAll("_", " ")}
                      </p>
                      <p className="text-xs text-white/45">
                        {new Date(a.startsAt).toLocaleString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-kia-light-gray bg-kia-surface px-3 py-2.5">
      <p className="kia-label text-kia-medium-gray">
        {label}
      </p>
      <p className="mt-0.5 font-[family-name:var(--font-kia-display)] text-lg font-bold">{value}</p>
    </div>
  );
}

function humanToolName(name: string) {
  const map: Record<string, string> = {
    get_customer_profile: "CRM profile",
    get_cdp_profile: "CDP intel",
    search_inventory: "DMS inventory",
    get_deal_status: "Deal status",
    get_crm_timeline: "CRM timeline",
    log_crm_note: "Logged note",
    schedule_appointment: "Appointment",
    get_vehicle_info: "Vehicle facts",
    get_teaching_lesson: "Teaching cue",
    list_teaching_moments: "Teaching list",
    draft_engagement_message: "SMS/email draft",
  };
  return map[name] ?? name;
}

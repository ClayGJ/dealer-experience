"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Turn = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const QUICK = [
  { label: "Lot open", prompt: "How should I open on the lot with this vehicle?" },
  { label: "Who it's for", prompt: "Who is this vehicle best for, and what should I ask first?" },
  { label: "Trim ladder", prompt: "Walk me the trim ladder and how to step a customer up." },
  { label: "Vs competition", prompt: "What strengths should I emphasize vs common competitors?" },
];

type Props = {
  slug: string;
  vehicleLabel: string;
};

export function VehicleAsk({ slug, vehicleLabel }: Props) {
  const [messages, setMessages] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: Turn = { id: `u_${Date.now()}`, role: "user", content: trimmed };
    const next = [...messages, userTurn];
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/library/${encodeURIComponent(slug)}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ask failed");
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="flex h-full min-h-[28rem] flex-col border border-kia-light-gray bg-kia-polar lg:min-h-0">
      <div className="border-b border-kia-light-gray px-4 py-3">
        <p className="text-xs text-kia-medium-gray">Ask AI</p>
        <p className="display mt-0.5 text-lg font-semibold">{vehicleLabel}</p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div>
            <p className="text-sm leading-relaxed text-kia-dark-gray">
              Ask about trims, talking points, who it’s for, or how to open on the lot.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  disabled={loading}
                  onClick={() => void send(q.prompt)}
                  className="kia-btn kia-btn-secondary !py-1.5 !text-xs"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "ml-6" : "mr-2"}>
            <div
              className={`whitespace-pre-wrap px-3 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-kia-midnight text-kia-polar"
                  : "bg-kia-surface text-kia-midnight"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && <p className="text-sm text-kia-medium-gray">Thinking…</p>}
        {error && <p className="text-sm text-kia-live-red">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSubmit} className="border-t border-kia-light-gray p-3">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this vehicle…"
            className="kia-input !py-2"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="kia-btn kia-btn-primary shrink-0 !py-2"
          >
            Ask
          </button>
        </div>
      </form>
    </div>
  );
}

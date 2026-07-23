import Link from "next/link";
import { KiaLogo } from "@/components/KiaLogo";

const MOMENTS = [
  {
    when: "Before they walk in",
    help: "Know who’s hot",
    detail:
      "CDP pulls engagement, propensity, and Easy Drive signals so you greet with context — not a blank slate.",
  },
  {
    when: "On the lot / in the car",
    help: "Know what to say",
    detail:
      "Teaching tools cue the right moment: highway ADAS, regen, charging confidence — one line, then let the car sell.",
  },
  {
    when: "Back at the desk",
    help: "Know how to close",
    detail:
      "DMS inventory + CRM drafts turn the drive into a payment conversation, appointment, or clean follow-up SMS.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-kia-midnight text-kia-polar">
      {/* Subtle rising diagonal — brand motif, not decorative noise */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-18deg, transparent, transparent 48px, #ffffff 48px, #ffffff 49px)",
        }}
      />
      <div
        className="pointer-events-none absolute -right-24 top-0 h-[70vh] w-[55vw]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(234,0,41,0.18) 0%, transparent 65%)",
        }}
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-7">
        <KiaLogo variant="polar" />
        <Link href="/assistant" className="kia-btn kia-btn-ghost-light px-4 py-2 text-sm">
          Open floor coach
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-5.75rem)] max-w-6xl flex-col justify-center px-6 pb-16 pt-4">
        <p className="animate-rise kia-label mb-5 text-kia-medium-gray">
          Movement that inspires · South Dade Kia
        </p>
        <h1 className="animate-rise max-w-4xl font-[family-name:var(--font-kia-display)] text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl md:text-[4.75rem]">
          AI that makes you
          <br />
          faster on the floor
        </h1>
        <div className="animate-rise-delay mt-6 h-[3px] w-28 bg-kia-live-red hero-scan" />
        <p className="animate-rise-delay mt-8 max-w-xl text-lg leading-relaxed text-kia-light-gray sm:text-xl">
          A salesperson coach that turns CDP, DMS, and CRM into the next thing to
          say, show, or send — while the customer is still with you.
        </p>
        <div className="animate-rise-delay-2 mt-10 flex flex-wrap gap-3">
          <Link href="/assistant" className="kia-btn kia-btn-primary px-7 py-3.5 text-sm">
            Coach me on a live customer
          </Link>
          <a href="#how" className="kia-btn kia-btn-ghost-light px-7 py-3.5 text-sm">
            How it helps you sell
          </a>
        </div>
      </section>

      <section id="how" className="relative z-10 border-t border-white/10 bg-kia-midnight-elevated">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="kia-label text-kia-live-red">Your day, with AI</p>
          <h2 className="mt-4 max-w-2xl font-[family-name:var(--font-kia-display)] text-3xl font-bold tracking-tight text-kia-polar sm:text-4xl">
            Three moments where a salesperson wins or loses
          </h2>

          <div className="mt-12 grid gap-0 md:grid-cols-3">
            {MOMENTS.map((m, i) => (
              <div
                key={m.when}
                className={`border-white/10 py-2 md:border-l md:px-8 md:py-0 ${i === 0 ? "md:border-l-0 md:pl-0" : ""}`}
              >
                <p className="kia-label text-kia-medium-gray">{m.when}</p>
                <h3 className="mt-3 font-[family-name:var(--font-kia-display)] text-2xl font-bold text-kia-polar">
                  {m.help}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-kia-light-gray">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 bg-kia-polar text-kia-midnight">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="kia-label text-kia-live-red">What the platform does for you</p>
              <ul className="mt-8 space-y-6">
                {[
                  {
                    t: "Walk-up brief in seconds",
                    d: "Stage, competitors, lease signals, and propensity — so your opener isn’t generic.",
                  },
                  {
                    t: "Teaching cues on the drive",
                    d: "Same Easy Drive DNA: when to demo HDA, regen, or charging — without dumping features.",
                  },
                  {
                    t: "Desk-ready next step",
                    d: "Match stock, draft the SMS, lock the appointment — while the emotion of the drive is fresh.",
                  },
                ].map((row) => (
                  <li key={row.t} className="flex gap-4">
                    <span className="mt-2 h-2 w-2 shrink-0 bg-kia-live-red" />
                    <div>
                      <p className="font-semibold text-kia-midnight">{row.t}</p>
                      <p className="mt-1 text-sm leading-relaxed text-kia-dark-gray">{row.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-kia-light-gray bg-kia-surface p-7">
              <p className="kia-label text-kia-medium-gray">Example · on the floor</p>
              <p className="mt-4 font-[family-name:var(--font-kia-display)] text-xl font-bold leading-snug text-kia-midnight">
                “Maya just finished Easy Drive. Lease ending in Oct. Liked EV6 vs Model Y.
                What’s my play?”
              </p>
              <div className="mt-6 space-y-3 text-sm text-kia-dark-gray">
                <p className="border-l-2 border-kia-live-red pl-3">
                  Propensity 78% — strike while the drive is warm
                </p>
                <p className="border-l-2 border-kia-live-red pl-3">
                  Put her in GT-Line demo · confirm lease term preference
                </p>
                <p className="border-l-2 border-kia-live-red pl-3">
                  Send SMS draft · book Saturday desk time
                </p>
              </div>
              <Link
                href="/assistant"
                className="kia-btn kia-btn-primary mt-8 px-5 py-2.5 text-sm"
              >
                Run this play →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 bg-kia-midnight px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <KiaLogo variant="polar" withWordmark={false} href={null} />
          <p className="text-xs text-kia-medium-gray">
            Kia · Midnight Black · Polar White · Live Red point accent
          </p>
        </div>
      </footer>
    </main>
  );
}

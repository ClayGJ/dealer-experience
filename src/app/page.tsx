import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import {
  FALLBACK_DEALERSHIP,
  getDealership,
  listCustomers,
  type DealershipInfo,
} from "@/lib/backbone/store";
import { listLibraryVehicles } from "@/lib/vehicles/library";

export const dynamic = "force-dynamic";

function stageLabel(stage: string) {
  return stage.replaceAll("_", " ");
}

function stagePriority(stage: string) {
  const order = [
    "negotiation",
    "test_drive",
    "consideration",
    "closing",
    "awareness",
    "delivery",
    "ownership",
  ];
  const i = order.indexOf(stage);
  return i === -1 ? 99 : i;
}

export default async function HomePage() {
  let dealership: DealershipInfo = FALLBACK_DEALERSHIP;
  let customers: Awaited<ReturnType<typeof listCustomers>> = [];
  let vehicles: Awaited<ReturnType<typeof listLibraryVehicles>> = [];

  try {
    [dealership, customers, vehicles] = await Promise.all([
      getDealership(),
      listCustomers(),
      listLibraryVehicles(),
    ]);
  } catch {
    // Keep empty floor state if DB is unavailable
  }

  const onFloor = [...customers].sort(
    (a, b) => stagePriority(a.stage) - stagePriority(b.stage)
  );

  return (
    <main className="min-h-screen bg-kia-polar text-kia-midnight">
      <SiteHeader active="home" />

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-6 sm:py-14">
        <p className="text-sm text-kia-dark-gray">{dealership.name}</p>
        <h1 className="display mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
          Floor
        </h1>
        <p className="mt-3 text-kia-dark-gray">What do you need right now?</p>

        <nav className="mt-10 space-y-3" aria-label="Primary">
          <Link
            href="/assistant"
            className="group flex items-center justify-between gap-4 border border-kia-light-gray bg-kia-surface px-5 py-5 transition-colors hover:border-kia-midnight"
          >
            <div>
              <p className="display text-xl font-semibold">Floor coach</p>
              <p className="mt-1 text-sm text-kia-dark-gray">
                Walk-up brief, teaching cue, stock match, SMS
              </p>
            </div>
            <span
              aria-hidden
              className="text-kia-medium-gray transition-transform group-hover:translate-x-0.5 group-hover:text-kia-midnight"
            >
              →
            </span>
          </Link>

          <Link
            href="/profiles"
            className="group flex items-center justify-between gap-4 border border-kia-light-gray px-5 py-5 transition-colors hover:border-kia-midnight"
          >
            <div>
              <p className="display text-xl font-semibold">Profiles</p>
              <p className="mt-1 text-sm text-kia-dark-gray">
                Live Easy Drive feedback and script content
              </p>
            </div>
            <span
              aria-hidden
              className="text-kia-medium-gray transition-transform group-hover:translate-x-0.5 group-hover:text-kia-midnight"
            >
              →
            </span>
          </Link>

          <Link
            href="/requests"
            className="group flex items-center justify-between gap-4 border border-kia-light-gray px-5 py-5 transition-colors hover:border-kia-midnight"
          >
            <div>
              <p className="display text-xl font-semibold">Requests</p>
              <p className="mt-1 text-sm text-kia-dark-gray">
                Approve Easy Drive web signups
              </p>
            </div>
            <span
              aria-hidden
              className="text-kia-medium-gray transition-transform group-hover:translate-x-0.5 group-hover:text-kia-midnight"
            >
              →
            </span>
          </Link>

          <Link
            href="/library"
            className="group flex items-center justify-between gap-4 border border-kia-light-gray px-5 py-5 transition-colors hover:border-kia-midnight"
          >
            <div>
              <p className="display text-xl font-semibold">Vehicle library</p>
              <p className="mt-1 text-sm text-kia-dark-gray">
                Model facts and 360° spin for the lot
              </p>
            </div>
            <span
              aria-hidden
              className="text-kia-medium-gray transition-transform group-hover:translate-x-0.5 group-hover:text-kia-midnight"
            >
              →
            </span>
          </Link>
        </nav>

        <section className="mt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="display text-lg font-semibold">Customers</h2>
            {onFloor.length > 0 && (
              <Link
                href="/assistant"
                className="text-sm text-kia-dark-gray hover:text-kia-midnight"
              >
                Open coach
              </Link>
            )}
          </div>

          {onFloor.length === 0 ? (
            <p className="mt-4 text-sm text-kia-dark-gray">No customers loaded.</p>
          ) : (
            <ul className="mt-4 divide-y divide-kia-light-gray border-y border-kia-light-gray">
              {onFloor.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/assistant?customerId=${encodeURIComponent(c.id)}`}
                    className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-kia-surface"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {c.firstName} {c.lastName}
                      </p>
                      <p className="mt-0.5 truncate text-sm capitalize text-kia-dark-gray">
                        {stageLabel(c.stage)}
                        {c.interests[0] ? ` · ${c.interests[0]}` : ""}
                      </p>
                    </div>
                    <span aria-hidden className="shrink-0 text-kia-medium-gray">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {vehicles.length > 0 && (
          <section className="mt-14">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="display text-lg font-semibold">Showroom</h2>
              <Link
                href="/library"
                className="text-sm text-kia-dark-gray hover:text-kia-midnight"
              >
                All vehicles
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-kia-light-gray border-y border-kia-light-gray">
              {vehicles.slice(0, 4).map((v) => (
                <li key={v.id}>
                  <Link
                    href={`/library/${v.slug}`}
                    className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-kia-surface"
                  >
                    <p className="font-medium">
                      {v.year} {v.name}
                    </p>
                    <span aria-hidden className="text-kia-medium-gray">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

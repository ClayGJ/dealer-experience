import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { Vehicle360Spinner } from "@/components/Vehicle360Spinner";
import { VehicleAsk } from "@/components/VehicleAsk";
import { getLibraryVehicle } from "@/lib/vehicles/library";

type Props = { params: Promise<{ slug: string }> };

function formatMsrp(n: number | null) {
  if (n == null) return null;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export default async function LibraryShowroomPage({ params }: Props) {
  const { slug } = await params;
  const vehicle = await getLibraryVehicle(slug);
  if (!vehicle) notFound();

  const content = vehicle.content as {
    sections?: Array<{ heading: string; body: string }>;
  };
  const trims = (vehicle.trims as Array<{ name: string; baseMsrp?: number }>) ?? [];
  const label = `${vehicle.year} ${vehicle.name}`;
  const msrp = formatMsrp(vehicle.startingMsrp);

  return (
    <div className="min-h-screen bg-kia-polar text-kia-midnight">
      <SiteHeader
        active="library"
        trailing={
          <Link href="/library" className="text-sm text-kia-dark-gray hover:text-kia-midnight">
            All vehicles
          </Link>
        }
      />

      <main className="mx-auto max-w-6xl px-5 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-kia-light-gray pb-6">
          <div>
            <p className="text-sm text-kia-dark-gray">Showroom</p>
            <h1 className="display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              {label}
            </h1>
            <p className="mt-2 text-sm text-kia-dark-gray">
              {msrp ? `From ${msrp}` : null}
              {msrp ? " · " : null}
              {vehicle.spinColors.length} colors
              {trims.length ? ` · ${trims.length} trims` : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            {vehicle.buildUrl && (
              <a
                href={vehicle.buildUrl}
                target="_blank"
                rel="noreferrer"
                className="text-kia-dark-gray hover:text-kia-midnight"
              >
                Build & Price
              </a>
            )}
            <a
              href={vehicle.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-kia-dark-gray hover:text-kia-midnight"
            >
              Kia.com
            </a>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.85fr] lg:items-start">
          <div>
            <Vehicle360Spinner
              colors={vehicle.spinColors}
              defaultHex={vehicle.defaultColorHex}
              alt={label}
            />

            {vehicle.tagline && (
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-kia-midnight sm:text-lg">
                {vehicle.tagline}
              </p>
            )}

            {vehicle.highlights.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {vehicle.highlights.slice(0, 6).map((h) => (
                  <li
                    key={h}
                    className="border-l-2 border-kia-live-red pl-3 text-sm leading-snug text-kia-dark-gray"
                  >
                    {h}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-5.5rem)]">
            <VehicleAsk slug={vehicle.slug} vehicleLabel={label} />
          </aside>
        </div>

        <div className="mt-12 grid gap-10 border-t border-kia-light-gray pt-10 lg:grid-cols-2">
          {trims.length > 0 && (
            <section>
              <h2 className="display text-lg font-semibold">Trims</h2>
              <ul className="mt-4 divide-y divide-kia-light-gray border-y border-kia-light-gray">
                {trims.slice(0, 10).map((t) => (
                  <li key={t.name} className="flex justify-between gap-4 py-3 text-sm">
                    <span className="font-medium">{t.name}</span>
                    {t.baseMsrp != null && (
                      <span className="text-kia-dark-gray">{formatMsrp(t.baseMsrp)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(content.sections?.length ?? 0) > 0 && (
            <section>
              <h2 className="display text-lg font-semibold">Talking points</h2>
              <div className="mt-4 space-y-6">
                {content.sections!.slice(0, 3).map((s) => (
                  <article key={s.heading}>
                    <h3 className="text-sm font-semibold">{s.heading}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-kia-dark-gray">{s.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

import type { Prisma } from "@prisma/client";

const KIA_ORIGIN = "https://www.kia.com";
const SERVICES = `${KIA_ORIGIN}/us/services/en`;
const FRAME_COUNT = 36;
const USER_AGENT =
  "Mozilla/5.0 (compatible; KiaDealerExperience/1.0; +https://localhost)";

export type SpinColor = {
  name: string;
  hex: string;
  code: string;
  frameCount: number;
  frameUrls: string[];
  profileUrl: string | null;
  swatchUrl: string | null;
  trimHint: string | null;
};

export type VehicleTrimSummary = {
  name: string;
  code?: string;
  baseMsrp?: number;
};

export type ScrapedVehicle = {
  slug: string;
  name: string;
  year: number;
  seriesId: string;
  sourceUrl: string;
  buildUrl: string;
  startingMsrp: number | null;
  tagline: string | null;
  heroImageUrl: string | null;
  highlights: string[];
  content: Prisma.InputJsonValue;
  spinColors: SpinColor[];
  defaultColorHex: string | null;
  trims: VehicleTrimSummary[];
};

type SeriesYear = {
  year: number;
  baseMsrp?: number;
  defaultImage?: string;
  modelTagline?: string;
  trims?: Array<{ name: string; code?: string; baseMsrp?: number }>;
};

type SeriesEntry = {
  name: string;
  seriesId: string;
  years: SeriesYear[];
};

function absUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${KIA_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

function decodeHtml(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(name: string, year: number) {
  return `${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .concat(`-${year}`);
}

function buildFrameUrls(exterior360Path: string, frames = FRAME_COUNT): string[] {
  const base = absUrl(exterior360Path)!;
  const urls: string[] = [];
  for (let i = 1; i <= frames; i++) {
    const n = i <= 9 ? `0${i}` : String(i);
    // Kia BNP three-sixty format (desktop rendition)
    urls.push(`${base}/${n}.png/jcr:content/renditions/desktop.png`);
  }
  return urls;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    next: { revalidate: 0 },
  });
  if (!res.ok) {
    throw new Error(`Kia API ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Failed to fetch page ${res.status}: ${url}`);
  return res.text();
}

/** Parse https://www.kia.com/us/en/telluride → { slugPart: telluride } */
export function parseKiaVehicleUrl(input: string): {
  pageUrl: string;
  slugPart: string;
} {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a full Kia URL, e.g. https://www.kia.com/us/en/telluride");
  }
  if (!url.hostname.includes("kia.com")) {
    throw new Error("URL must be on kia.com");
  }
  const parts = url.pathname.split("/").filter(Boolean);
  // /us/en/telluride or /us/en/vehicles/telluride/2027
  let slugPart = parts[parts.length - 1] ?? "";
  if (/^\d{4}$/.test(slugPart) && parts.length >= 2) {
    slugPart = parts[parts.length - 2];
  }
  if (slugPart === "en" || slugPart === "us" || !slugPart) {
    throw new Error("Could not detect vehicle slug from URL");
  }
  const pageUrl = `${KIA_ORIGIN}/us/en/${slugPart}`;
  return { pageUrl, slugPart };
}

function collectExteriorColors(node: unknown): Array<{
  name: string;
  hex: string;
  code: string;
  exterior360: string;
  exteriorProfile?: string;
  exteriorSwatchImg?: string;
  defaultColor?: boolean;
  trimHint?: string;
}> {
  const out: Array<{
    name: string;
    hex: string;
    code: string;
    exterior360: string;
    exteriorProfile?: string;
    exteriorSwatchImg?: string;
    defaultColor?: boolean;
    trimHint?: string;
  }> = [];

  const walk = (n: unknown, trimHint: string | null) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) {
      n.forEach((child) => walk(child, trimHint));
      return;
    }
    const obj = n as Record<string, unknown>;
    const nextTrim =
      typeof obj.title === "string" &&
      (obj.type === "trim" ||
        obj.discriminator === "trim" ||
        (typeof obj.code === "string" && obj.code.length <= 8 && obj.children))
        ? obj.title
        : trimHint;

    if (typeof obj.exterior360 === "string" && obj.exterior360.includes("/360")) {
      const hex = String(obj.hex ?? obj.code ?? "").replace("#", "").toLowerCase();
      out.push({
        name: String(obj.displayName ?? obj.title ?? obj.name ?? "Color"),
        hex,
        code: String(obj.code ?? hex),
        exterior360: obj.exterior360,
        exteriorProfile:
          typeof obj.exteriorProfile === "string" ? obj.exteriorProfile : undefined,
        exteriorSwatchImg:
          typeof obj.exteriorSwatchImg === "string" ? obj.exteriorSwatchImg : undefined,
        defaultColor: Boolean(obj.defaultColor || obj.isDefault),
        trimHint: nextTrim ?? undefined,
      });
    }
    for (const v of Object.values(obj)) walk(v, nextTrim);
  };

  walk(node, null);
  return out;
}

function dedupeColors(
  colors: ReturnType<typeof collectExteriorColors>
): SpinColor[] {
  const byHex = new Map<string, (typeof colors)[number]>();
  for (const c of colors) {
    if (!c.hex || !c.exterior360) continue;
    const existing = byHex.get(c.hex);
    if (!existing || (c.defaultColor && !existing.defaultColor)) {
      byHex.set(c.hex, c);
    }
  }
  return [...byHex.values()].map((c) => ({
    name: c.name,
    hex: c.hex,
    code: c.code,
    frameCount: FRAME_COUNT,
    frameUrls: buildFrameUrls(c.exterior360),
    profileUrl: absUrl(c.exteriorProfile ?? null),
    swatchUrl: absUrl(c.exteriorSwatchImg ?? null),
    trimHint: c.trimHint ?? null,
  }));
}

function scrapeMepContent(html: string): {
  title: string | null;
  highlights: string[];
  sections: Array<{ heading: string; body: string }>;
  heroImageUrl: string | null;
} {
  const title =
    html.match(/<h1[^>]*>\s*([\s\S]*?)\s*<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "") ??
    null;
  const cleanTitle = title ? decodeHtml(title) : null;

  const highlights: string[] = [];
  // Bullet-like short lines near hero
  for (const m of html.matchAll(/<(?:li|p|h3|div)[^>]*>\s*([^<]{12,90})\s*</gi)) {
    const t = decodeHtml(m[1]);
    if (
      /passenger|legroom|ground clearance|driver assistance|warranty|towing|hp|MPG|range/i.test(
        t
      ) &&
      !highlights.includes(t)
    ) {
      highlights.push(t);
    }
    if (highlights.length >= 6) break;
  }

  const sections: Array<{ heading: string; body: string }> = [];
  for (const m of html.matchAll(
    /<h2[^>]*>\s*([\s\S]*?)\s*<\/h2>[\s\S]{0,200}?<p[^>]*>\s*([\s\S]*?)\s*<\/p>/gi
  )) {
    const heading = decodeHtml(m[1].replace(/<[^>]+>/g, ""));
    const body = decodeHtml(m[2].replace(/<[^>]+>/g, ""));
    if (heading.length > 2 && body.length > 40) {
      sections.push({ heading, body });
    }
    if (sections.length >= 8) break;
  }

  const hero =
    html.match(
      /content\/dam\/kia\/us\/en\/vehicles\/[^"'\s]+(?:hero|mep)[^"'\s]+\.(?:jpg|jpeg|png|webp)/i
    )?.[0] ?? null;

  return {
    title: cleanTitle,
    highlights,
    sections,
    heroImageUrl: hero ? absUrl(`/${hero.replace(/^\//, "")}`) : null,
  };
}

export function seriesNameToSlugPart(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function listKiaUsSeries(): Promise<SeriesEntry[]> {
  const data = await fetchJson<{ allSeries: SeriesEntry[] }>(
    `${SERVICES}/vehicle/allSeries/build`
  );
  return data.allSeries ?? [];
}

function pickLatestYear(series: SeriesEntry, year?: number): SeriesYear {
  const years = [...series.years].sort((a, b) => b.year - a.year);
  if (year != null) {
    const match = years.find((y) => y.year === year);
    if (!match) {
      throw new Error(`No ${year} model year for ${series.name}`);
    }
    return match;
  }
  if (!years[0]) throw new Error(`No model years for ${series.name}`);
  return years[0];
}

async function resolveSeries(
  slugPart: string
): Promise<{ series: SeriesEntry; year: SeriesYear }> {
  const allSeries = await listKiaUsSeries();
  const normalized = slugPart.replace(/-/g, "").toLowerCase();
  const series = allSeries.find((s) => {
    const n = s.name.replace(/\s+/g, "").toLowerCase();
    const slug = seriesNameToSlugPart(s.name);
    return (
      n === normalized ||
      slug === slugPart.toLowerCase() ||
      slug.includes(slugPart.toLowerCase()) ||
      slugPart.toLowerCase().includes(slug)
    );
  });
  if (!series) {
    throw new Error(
      `No BNP series match for "${slugPart}". Try the exact model page URL.`
    );
  }
  return { series, year: pickLatestYear(series) };
}

function buildFromSeries(
  series: SeriesEntry,
  year: SeriesYear,
  colors: SpinColor[],
  mep: ReturnType<typeof scrapeMepContent> | null,
  pageUrl: string,
  slugPart: string
): ScrapedVehicle {
  const preferred =
    colors.find((c) => /panthera|metal|ebony|black/i.test(c.name)) ?? colors[0];
  const trimSummaries: VehicleTrimSummary[] = (year.trims ?? []).map((t) => ({
    name: t.name,
    code: t.code,
    baseMsrp: t.baseMsrp,
  }));
  const heroFromSeries = absUrl(year.defaultImage ?? null);

  return {
    slug: slugify(series.name, year.year),
    name: series.name,
    year: year.year,
    seriesId: series.seriesId,
    sourceUrl: pageUrl,
    buildUrl: `${KIA_ORIGIN}/us/en/build/${slugPart}/${year.year}`,
    startingMsrp: year.baseMsrp ?? null,
    tagline: year.modelTagline ?? mep?.sections[0]?.body?.slice(0, 180) ?? null,
    heroImageUrl: mep?.heroImageUrl ?? heroFromSeries ?? preferred?.profileUrl ?? null,
    highlights: mep?.highlights?.length
      ? mep.highlights
      : [
          `${colors.length} exterior colors with 360° spins`,
          `${trimSummaries.length || "Multiple"} trims available`,
        ],
    content: {
      pageTitle: mep?.title ?? `${year.year} ${series.name}`,
      sections: mep?.sections ?? [],
      importedFrom: pageUrl,
      bnpSeriesId: series.seriesId,
    },
    spinColors: colors,
    defaultColorHex: colors.find((c) => c.hex)?.hex ?? colors[0]?.hex ?? null,
    trims: trimSummaries,
  };
}

/** Scrape latest (or specific) model year for a Kia US seriesId from the catalog. */
export async function scrapeKiaSeries(
  seriesId: string,
  year?: number
): Promise<ScrapedVehicle> {
  const allSeries = await listKiaUsSeries();
  const series = allSeries.find((s) => s.seriesId === seriesId);
  if (!series) {
    throw new Error(`Unknown Kia seriesId: ${seriesId}`);
  }

  const yearEntry = pickLatestYear(series, year);
  const slugPart = seriesNameToSlugPart(series.name);
  const pageUrl = `${KIA_ORIGIN}/us/en/${slugPart}`;

  let colors = dedupeColors(collectExteriorColors(yearEntry));
  if (!colors.length) {
    const bnp = await fetchJson<{ vehicle: unknown }>(
      `${SERVICES}/bnpVehicle/${series.seriesId}/${yearEntry.year}`
    );
    colors = dedupeColors(collectExteriorColors(bnp));
  }
  if (!colors.length) {
    throw new Error(`No exterior 360 spins for ${series.name} ${yearEntry.year}`);
  }

  const mepHtml = await fetchText(pageUrl).catch(() => "");
  const mep = mepHtml ? scrapeMepContent(mepHtml) : null;
  return buildFromSeries(series, yearEntry, colors, mep, pageUrl, slugPart);
}

export type KiaImportResult = {
  ok: Array<{ slug: string; name: string; year: number; colors: number }>;
  failed: Array<{ seriesId: string; name: string; error: string }>;
};

/** Scrape every current Kia US series (latest model year each). */
export async function scrapeAllKiaUsVehicles(): Promise<{
  vehicles: ScrapedVehicle[];
  failed: KiaImportResult["failed"];
}> {
  const allSeries = await listKiaUsSeries();
  const vehicles: ScrapedVehicle[] = [];
  const failed: KiaImportResult["failed"] = [];

  for (const series of allSeries) {
    try {
      const scraped = await scrapeKiaSeries(series.seriesId);
      vehicles.push(scraped);
    } catch (error) {
      failed.push({
        seriesId: series.seriesId,
        name: series.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return { vehicles, failed };
}

async function discoverSeriesFromBuildPage(
  slugPart: string,
  year: number
): Promise<{ seriesId: string; seriesName: string } | null> {
  try {
    const html = await fetchText(`${KIA_ORIGIN}/us/en/build/${slugPart}/${year}`);
    const id = html.match(/:series-id="'([A-Z0-9]+)'"/)?.[1];
    const name = html.match(/:series-name="'([^']+)'"/)?.[1];
    if (id && name) return { seriesId: id, seriesName: name };
  } catch {
    /* ignore */
  }
  return null;
}

export async function scrapeKiaVehicle(inputUrl: string): Promise<ScrapedVehicle> {
  const { pageUrl, slugPart } = parseKiaVehicleUrl(inputUrl);

  let series: SeriesEntry;
  let year: SeriesYear;

  try {
    ({ series, year } = await resolveSeries(slugPart));
  } catch (err) {
    const mepHtml = await fetchText(pageUrl);
    const yearGuess =
      Number(mepHtml.match(/20\d{2}\s+[A-Za-z]/)?.[0]?.slice(0, 4)) || 2027;
    const discovered = await discoverSeriesFromBuildPage(slugPart, yearGuess);
    if (!discovered) throw err;
    series = {
      name: discovered.seriesName,
      seriesId: discovered.seriesId,
      years: [{ year: yearGuess }],
    };
    year = series.years[0];
  }

  const [bnp, mepHtml] = await Promise.all([
    fetchJson<{ vehicle: unknown }>(
      `${SERVICES}/bnpVehicle/${series.seriesId}/${year.year}`
    ).catch(() => null),
    fetchText(pageUrl).catch(() => ""),
  ]);

  let colors = dedupeColors(collectExteriorColors(year));
  if (!colors.length && bnp) {
    colors = dedupeColors(collectExteriorColors(bnp));
  }
  if (!colors.length) {
    throw new Error("No exterior 360 spins found in BNP vehicle data");
  }

  const mep = mepHtml ? scrapeMepContent(mepHtml) : null;
  return buildFromSeries(series, year, colors, mep, pageUrl, slugPart);
}


import { prisma } from "@/lib/db";
import type { ScrapedVehicle, SpinColor } from "@/lib/vehicles/scrape-kia";
import type { Prisma } from "@prisma/client";

export type VehicleLibraryRecord = {
  id: string;
  slug: string;
  name: string;
  year: number;
  seriesId: string;
  sourceUrl: string;
  buildUrl: string | null;
  startingMsrp: number | null;
  tagline: string | null;
  heroImageUrl: string | null;
  highlights: string[];
  content: Prisma.JsonValue;
  spinColors: SpinColor[];
  defaultColorHex: string | null;
  trims: Prisma.JsonValue;
  scrapedAt: string;
};

function mapRow(row: {
  id: string;
  slug: string;
  name: string;
  year: number;
  seriesId: string;
  sourceUrl: string;
  buildUrl: string | null;
  startingMsrp: number | null;
  tagline: string | null;
  heroImageUrl: string | null;
  highlights: string[];
  content: Prisma.JsonValue;
  spinColors: Prisma.JsonValue;
  defaultColorHex: string | null;
  trims: Prisma.JsonValue;
  scrapedAt: Date;
}): VehicleLibraryRecord {
  return {
    ...row,
    startingMsrp: row.startingMsrp,
    spinColors: row.spinColors as SpinColor[],
    scrapedAt: row.scrapedAt.toISOString(),
  };
}

export async function listLibraryVehicles() {
  const rows = await prisma.vehicleLibraryItem.findMany({
    orderBy: [{ year: "desc" }, { name: "asc" }],
  });
  return rows.map(mapRow);
}

export async function getLibraryVehicle(slug: string) {
  const row = await prisma.vehicleLibraryItem.findUnique({ where: { slug } });
  return row ? mapRow(row) : null;
}

export async function upsertLibraryVehicle(data: ScrapedVehicle) {
  const row = await prisma.vehicleLibraryItem.upsert({
    where: { slug: data.slug },
    create: {
      slug: data.slug,
      name: data.name,
      year: data.year,
      seriesId: data.seriesId,
      sourceUrl: data.sourceUrl,
      buildUrl: data.buildUrl,
      startingMsrp: data.startingMsrp,
      tagline: data.tagline,
      heroImageUrl: data.heroImageUrl,
      highlights: data.highlights,
      content: data.content,
      spinColors: data.spinColors as unknown as Prisma.InputJsonValue,
      defaultColorHex: data.defaultColorHex,
      trims: data.trims as unknown as Prisma.InputJsonValue,
      scrapedAt: new Date(),
    },
    update: {
      name: data.name,
      year: data.year,
      seriesId: data.seriesId,
      sourceUrl: data.sourceUrl,
      buildUrl: data.buildUrl,
      startingMsrp: data.startingMsrp,
      tagline: data.tagline,
      heroImageUrl: data.heroImageUrl,
      highlights: data.highlights,
      content: data.content,
      spinColors: data.spinColors as unknown as Prisma.InputJsonValue,
      defaultColorHex: data.defaultColorHex,
      trims: data.trims as unknown as Prisma.InputJsonValue,
      scrapedAt: new Date(),
    },
  });
  return mapRow(row);
}

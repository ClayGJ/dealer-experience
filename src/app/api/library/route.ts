import { NextRequest, NextResponse } from "next/server";
import {
  getLibraryVehicle,
  listLibraryVehicles,
  upsertLibraryVehicle,
} from "@/lib/vehicles/library";
import {
  listKiaUsSeries,
  scrapeKiaSeries,
  scrapeKiaVehicle,
} from "@/lib/vehicles/scrape-kia";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug");
    if (slug) {
      const vehicle = await getLibraryVehicle(slug);
      if (!vehicle) {
        return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
      }
      return NextResponse.json({ vehicle });
    }
    const vehicles = await listLibraryVehicles();
    return NextResponse.json({ vehicles });
  } catch (error) {
    console.error("library GET", error);
    return NextResponse.json({ error: "Failed to load library" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: string; importAll?: boolean };

    if (body.importAll) {
      const catalog = await listKiaUsSeries();
      const imported = [];
      const failed = [];

      for (const series of catalog) {
        try {
          const scraped = await scrapeKiaSeries(series.seriesId);
          const vehicle = await upsertLibraryVehicle(scraped);
          imported.push({
            slug: vehicle.slug,
            name: vehicle.name,
            year: vehicle.year,
            colors: vehicle.spinColors.length,
          });
        } catch (error) {
          failed.push({
            seriesId: series.seriesId,
            name: series.name,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      return NextResponse.json({
        imported,
        failed,
        total: catalog.length,
      });
    }

    if (!body.url?.trim()) {
      return NextResponse.json({ error: "url is required" }, { status: 400 });
    }

    const scraped = await scrapeKiaVehicle(body.url);
    const vehicle = await upsertLibraryVehicle(scraped);

    return NextResponse.json({
      vehicle,
      meta: {
        colors: vehicle.spinColors.length,
        framesPerColor: vehicle.spinColors[0]?.frameCount ?? 0,
        source: scraped.sourceUrl,
      },
    });
  } catch (error) {
    console.error("library import", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Import failed",
      },
      { status: 500 }
    );
  }
}

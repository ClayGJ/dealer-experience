import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const { upsertLibraryVehicle } = await import("../src/lib/vehicles/library");
  const { listKiaUsSeries, scrapeKiaSeries } = await import(
    "../src/lib/vehicles/scrape-kia"
  );
  type KiaImportResult = {
    ok: Array<{ slug: string; name: string; year: number; colors: number }>;
    failed: Array<{ seriesId: string; name: string; error: string }>;
  };

  const catalog = await listKiaUsSeries();
  console.log(`Kia US catalog: ${catalog.length} series`);

  const ok: KiaImportResult["ok"] = [];
  const failed: KiaImportResult["failed"] = [];

  for (const series of catalog) {
    const label = `${series.name} (${series.seriesId})`;
    process.stdout.write(`→ ${label} … `);
    try {
      const scraped = await scrapeKiaSeries(series.seriesId);
      const saved = await upsertLibraryVehicle(scraped);
      ok.push({
        slug: saved.slug,
        name: saved.name,
        year: saved.year,
        colors: saved.spinColors.length,
      });
      console.log(`ok ${saved.year} · ${saved.spinColors.length} colors · ${saved.slug}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failed.push({
        seriesId: series.seriesId,
        name: series.name,
        error: message,
      });
      console.log(`FAIL ${message}`);
    }
  }

  console.log("\nDone");
  console.log(`Imported ${ok.length}/${catalog.length}`);
  if (failed.length) {
    console.log("Failed:");
    for (const f of failed) {
      console.log(`  - ${f.name}: ${f.error}`);
    }
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

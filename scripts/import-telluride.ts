import "dotenv/config";
import { scrapeKiaVehicle } from "../src/lib/vehicles/scrape-kia";
import { upsertLibraryVehicle } from "../src/lib/vehicles/library";

async function main() {
  const scraped = await scrapeKiaVehicle("https://www.kia.com/us/en/telluride");
  console.log(
    JSON.stringify(
      {
        slug: scraped.slug,
        name: scraped.name,
        year: scraped.year,
        seriesId: scraped.seriesId,
        msrp: scraped.startingMsrp,
        colors: scraped.spinColors.length,
        sampleFrame: scraped.spinColors[0]?.frameUrls[0],
        highlights: scraped.highlights.slice(0, 3),
      },
      null,
      2
    )
  );
  const saved = await upsertLibraryVehicle(scraped);
  console.log("saved", saved.slug, saved.id);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

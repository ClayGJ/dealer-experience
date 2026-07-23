import type { VehicleLibraryRecord } from "@/lib/vehicles/library";
import { FALLBACK_DEALERSHIP } from "@/lib/backbone/store";

type TrimRow = { name: string; baseMsrp?: number; code?: string };
type ContentShape = {
  sections?: Array<{ heading: string; body: string }>;
  pageTitle?: string;
};

function formatMsrp(n: number | null | undefined) {
  if (n == null) return null;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

/** Compact fact pack for the vehicle Q&A model. */
export function buildVehicleFactPack(vehicle: VehicleLibraryRecord) {
  const trims = (vehicle.trims as TrimRow[]) ?? [];
  const content = (vehicle.content ?? {}) as ContentShape;
  const colors = vehicle.spinColors.map((c) => c.name).filter(Boolean);

  return {
    year: vehicle.year,
    name: vehicle.name,
    slug: vehicle.slug,
    startingMsrp: vehicle.startingMsrp,
    startingMsrpLabel: formatMsrp(vehicle.startingMsrp),
    tagline: vehicle.tagline,
    highlights: vehicle.highlights,
    colors,
    colorCount: colors.length,
    trims: trims.map((t) => ({
      name: t.name,
      msrp: formatMsrp(t.baseMsrp) ?? undefined,
    })),
    sections: (content.sections ?? []).slice(0, 6).map((s) => ({
      heading: s.heading,
      body: s.body.slice(0, 500),
    })),
    sourceUrl: vehicle.sourceUrl,
    buildUrl: vehicle.buildUrl,
  };
}

export function buildVehicleAskPrompt(vehicle: VehicleLibraryRecord) {
  const facts = buildVehicleFactPack(vehicle);
  const dealership = FALLBACK_DEALERSHIP;

  return `You are the Kia vehicle specialist for ${dealership.locationLabel}.

You answer questions about ONE vehicle on the floor: the ${facts.year} ${facts.name}.

Use ONLY the fact pack below plus general Kia product knowledge that is consistent with it.
If something is not in the pack (exact range, towing, horsepower, incentives), say what you know from the pack and note that the advisor should confirm on Kia.com or in the DMS — do not invent numbers.

Fact pack (JSON):
${JSON.stringify(facts, null, 2)}

Voice:
- Concise, floor-ready. Advisors are standing with a customer.
- Prefer short bullets or a tight 2–4 sentence answer.
- When useful, add one teaching tip (what to say / show next).
- Never bash competitors by name-calling; reframe to Kia strengths.
- Stay on this vehicle unless asked to compare briefly.`;
}

export function demoVehicleReply(
  userText: string,
  vehicle: VehicleLibraryRecord
): string {
  const facts = buildVehicleFactPack(vehicle);
  const lower = userText.toLowerCase();
  const label = `${facts.year} ${facts.name}`;

  if (lower.includes("trim") || lower.includes("msrp") || lower.includes("price")) {
    const trimLines = facts.trims.length
      ? facts.trims
          .slice(0, 6)
          .map((t) => `• ${t.name}${t.msrp ? ` — from ${t.msrp}` : ""}`)
          .join("\n")
      : "• Trim ladder not loaded — confirm on the build page.";
    return `${label} trim ladder (demo):\n\n${trimLines}\n\nStarting from ${facts.startingMsrpLabel ?? "MSRP on file"}.\nTip: Walk the customer up one trim on the feature they already care about.`;
  }

  if (lower.includes("color") || lower.includes("paint") || lower.includes("spin")) {
    return `${label} exterior (demo):\n\n• ${facts.colorCount} colors with 360° spins on this page\n• Swatches: ${facts.colors.slice(0, 6).join(", ")}${facts.colors.length > 6 ? "…" : ""}\n\nTip: Spin to their color before feature talk — ownership starts visually.`;
  }

  if (lower.includes("who") || lower.includes("for") || lower.includes("customer")) {
    return `Who ${label} fits (demo):\n\n• ${facts.tagline ?? "Match to their job-to-be-done, not the brochure."}\n${facts.highlights
      .slice(0, 3)
      .map((h) => `• ${h}`)
      .join("\n")}\n\nNext: Ask what they drive now, then pick one highlight that beats that car.`;
  }

  const highlightBlock = facts.highlights.length
    ? facts.highlights.slice(0, 4).map((h) => `• ${h}`).join("\n")
    : "• Pull highlights from the MEP page if empty.";

  return `${label} quick brief (demo — add OPENAI_API_KEY for full answers):\n\n${facts.tagline ? `${facts.tagline}\n\n` : ""}${highlightBlock}\n\nFrom ${facts.startingMsrpLabel ?? "MSRP on file"} · ${facts.colorCount} colors · ${facts.trims.length || "multiple"} trims.\n\nTry: “Walk me the trim ladder” or “How should I open on the lot?”`;
}

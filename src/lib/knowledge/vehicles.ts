/** Vehicle knowledge — adapted from kia-test-drive Easy Drive knowledge package. */

export type VehicleTopic =
  | "performance"
  | "charging"
  | "comfort"
  | "tech"
  | "safety"
  | "ownership"
  | "comparison";

export type VehicleKnowledge = {
  model: string;
  tagline: string;
  topics: Record<
    VehicleTopic,
    {
      title: string;
      blurbs: string[];
      talkingPoints: string[];
    }
  >;
};

export const vehicleCatalog: Record<string, VehicleKnowledge> = {
  EV6: {
    model: "EV6",
    tagline: "Electric crossover with fast charging and athletic drive feel",
    topics: {
      performance: {
        title: "Performance",
        blurbs: [
          "Dual-motor AWD delivers up to 576 horsepower on GT",
          "0-60 mph in under 3.5 seconds (GT trim)",
          "Instant torque with responsive handling",
          "Sporty drive character without sacrificing daily usability",
        ],
        talkingPoints: [
          "Ask what they drive now — contrast throttle response.",
          "If they cross-shop Model Y, focus on ride comfort + cabin quiet.",
        ],
      },
      charging: {
        title: "Charging & Range",
        blurbs: [
          "Up to ~310 miles EPA-estimated range (trim dependent)",
          "800V architecture enables ultra-fast DC charging",
          "10–80% in about 18 minutes on a sufficiently powerful charger",
          "Compatible with major public networks; home Level 2 is ideal overnight",
        ],
        talkingPoints: [
          "Map their commute miles before quoting range anxiety answers.",
          "If lease-minded, emphasize charging convenience over long-term battery ownership myths.",
        ],
      },
      comfort: {
        title: "Comfort & Space",
        blurbs: [
          "Spacious cabin with premium materials",
          "Generous cargo with seats folded",
          "Quiet EV cabin with low road noise",
          "Available panoramic roof",
        ],
        talkingPoints: [
          "Have them sit in the second row if family use came up in discovery.",
        ],
      },
      tech: {
        title: "Technology",
        blurbs: [
          "Dual 12.3-inch curved displays",
          "Wireless Apple CarPlay and Android Auto",
          "Available AR Head-Up Display",
          "Over-the-air software updates",
        ],
        talkingPoints: [
          "Demo one hero screen flow — don't tour every menu.",
        ],
      },
      safety: {
        title: "Safety & Driver Assist",
        blurbs: [
          "Kia Drive Wise assistance suite",
          "Highway Driving Assist for supported highway driving",
          "Forward / blind-spot collision assistance",
          "Available Surround View Monitor",
        ],
        talkingPoints: [
          "On highway stretches of Easy Drive, narrate HDA briefly — then let them feel it.",
        ],
      },
      ownership: {
        title: "Ownership",
        blurbs: [
          "Strong Kia warranty coverage on vehicle and EV components (confirm current program)",
          "Lower scheduled maintenance vs many ICE vehicles",
          "Dealer support for charging questions and software updates",
        ],
        talkingPoints: [
          "Warranty is a conversion lever vs Tesla for many shoppers — use facts, not fear.",
        ],
      },
      comparison: {
        title: "Competitive framing",
        blurbs: [
          "Vs Model Y: often wins on ride comfort, warranty perception, and design distinctiveness",
          "Vs Ioniq 5: shared roots — differentiate on drive character, available GT performance, and dealership experience",
          "Vs Mach-E: lean into charging speed story and cabin tech layout",
        ],
        talkingPoints: [
          "Never trash competitors. Ask what they liked, then bridge to EV6 strengths.",
        ],
      },
    },
  },
  Telluride: {
    model: "Telluride",
    tagline: "Three-row family SUV with strong value and towing capability",
    topics: {
      performance: {
        title: "Performance",
        blurbs: [
          "Confident V6 power for family hauling and highway merges",
          "Available AWD for wet Florida weather confidence",
          "Available towing package for weekend gear",
        ],
        talkingPoints: ["Confirm real towing needs — boat, trailer, or occasional."],
      },
      charging: {
        title: "Fuel & Efficiency",
        blurbs: [
          "Gasoline powertrain — no charging learning curve",
          "Competitive efficiency for a three-row SUV",
        ],
        talkingPoints: ["If EV-curious but not ready, acknowledge without pushing EV6."],
      },
      comfort: {
        title: "Comfort & Space",
        blurbs: [
          "True three-row usability",
          "Premium SX Prestige cabin appointments",
          "Quiet highway manners for family trips",
        ],
        talkingPoints: ["Put kids or adult passengers in row three during the walkaround."],
      },
      tech: {
        title: "Technology",
        blurbs: [
          "Large dual displays on higher trims",
          "Available premium audio",
          "Strong ADAS suite for family safety",
        ],
        talkingPoints: ["Keep tech demo focused on car-seat friendly features."],
      },
      safety: {
        title: "Safety",
        blurbs: [
          "Comprehensive driver assistance",
          "Strong visibility and available surround camera",
        ],
        talkingPoints: ["Lead with family protection, not feature names."],
      },
      ownership: {
        title: "Ownership",
        blurbs: [
          "Kia warranty value story",
          "High residual strength historically in segment",
        ],
        talkingPoints: ["Use residual/value as a Palisade/Highlander bridge."],
      },
      comparison: {
        title: "Competitive framing",
        blurbs: [
          "Vs Palisade: twin-platform familiarity — win on trim value and advisor rapport",
          "Vs Highlander: emphasize space and features-per-dollar",
        ],
        talkingPoints: ["Ask which competitor they sat in last — tailor the walkaround."],
      },
    },
  },
  Sportage: {
    model: "Sportage",
    tagline: "Compact SUV with hybrid efficiency and modern cabin tech",
    topics: {
      performance: {
        title: "Performance",
        blurbs: [
          "Hybrid power for responsive daily driving",
          "Confident size for city + highway mix",
        ],
        talkingPoints: ["Ask about parking and garage constraints."],
      },
      charging: {
        title: "Efficiency",
        blurbs: [
          "Hybrid — fill with gas, no plug required",
          "Strong fuel economy for commuting",
        ],
        talkingPoints: ["Perfect bridge for EV-curious but charger-hesitant buyers."],
      },
      comfort: {
        title: "Comfort",
        blurbs: ["Modern cabin", "Supportive seats for commuting", "Useful cargo for active weekends"],
        talkingPoints: ["Compare cargo to their current crossover."],
      },
      tech: {
        title: "Technology",
        blurbs: ["Panoramic display on higher trims", "Wireless smartphone integration"],
        talkingPoints: ["One crisp demo beats a feature dump."],
      },
      safety: {
        title: "Safety",
        blurbs: ["Highway Driving Assist available", "Full Drive Wise suite on many trims"],
        talkingPoints: ["On test drive, call out lane centering briefly."],
      },
      ownership: {
        title: "Ownership",
        blurbs: ["Hybrid maintenance profile", "Kia warranty coverage"],
        talkingPoints: ["Vs RAV4 Hybrid: warranty + design differentiation."],
      },
      comparison: {
        title: "Competitive framing",
        blurbs: [
          "Vs RAV4 Hybrid: style, warranty, and available equipment story",
          "Vs Tucson Hybrid: lean into dealership experience and inventory reality",
        ],
        talkingPoints: ["Bring payment estimates only when they ask — stay consultative."],
      },
    },
  },
};

export function normalizeModel(model: string): string {
  const key = model.trim().toLowerCase();
  if (key.includes("ev6")) return "EV6";
  if (key.includes("telluride")) return "Telluride";
  if (key.includes("sportage")) return "Sportage";
  const exact = Object.keys(vehicleCatalog).find((m) => m.toLowerCase() === key);
  return exact ?? model;
}

export function getVehicleKnowledge(model: string, topic?: VehicleTopic) {
  const normalized = normalizeModel(model);
  const vehicle = vehicleCatalog[normalized];
  if (!vehicle) {
    return {
      found: false as const,
      availableModels: Object.keys(vehicleCatalog),
      message: `No knowledge base entry for "${model}".`,
    };
  }
  if (!topic) {
    return { found: true as const, vehicle };
  }
  return {
    found: true as const,
    vehicle: {
      model: vehicle.model,
      tagline: vehicle.tagline,
      topic: vehicle.topics[topic],
    },
  };
}

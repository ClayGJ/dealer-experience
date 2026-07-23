import type { TeachingMoment } from "@/lib/types";
import { normalizeModel } from "@/lib/knowledge/vehicles";

export type TeachingLesson = {
  moment: TeachingMoment;
  title: string;
  model: string;
  coachScript: string;
  customerFacingCue: string;
  whyItConverts: string;
  checklist: string[];
};

const lessons: TeachingLesson[] = [
  {
    moment: "pull_out",
    title: "Leaving the lot — first impressions",
    model: "EV6",
    coachScript:
      "As you exit, let them notice cabin quiet and how little throttle it takes. One sentence, then silence so they feel it.",
    customerFacingCue:
      "Notice how quiet it is pulling out — and how little pedal you need for a smooth launch.",
    whyItConverts:
      "First 60 seconds set the emotional benchmark vs their current car and competitors.",
    checklist: ["Mirrors set", "Seat position OK", "Phone secured", "One calm pull-out cue"],
  },
  {
    moment: "acceleration",
    title: "Instant torque moment",
    model: "EV6",
    coachScript:
      "On a safe straight, invite a firm but controlled roll-on. Tie it to their commute merge — not a drag-strip pitch.",
    customerFacingCue:
      "When it's clear, give it a confident roll-on — that's the EV6 torque people remember from their first merge.",
    whyItConverts: "Turns abstract 'EV performance' into a bodily memory.",
    checklist: ["Safe road", "Ask permission", "One acceleration", "Ask how it compares to current car"],
  },
  {
    moment: "highway",
    title: "Highway Driving Assist teach",
    model: "EV6",
    coachScript:
      "On a calm highway stretch, briefly explain HDA, engage if appropriate, then stop talking. Let the system sell itself.",
    customerFacingCue:
      "On this stretch we can use Highway Driving Assist — it helps with steering and speed in supported conditions. Hands stay ready.",
    whyItConverts: "ADAS confidence reduces 'EV + highway anxiety' objections.",
    checklist: ["Explain briefly", "Engage once", "Hands-on reminder", "Ask comfort level"],
  },
  {
    moment: "city",
    title: "City regen / one-pedal feel",
    model: "EV6",
    coachScript:
      "On surface streets, introduce regen or i-Pedal lightly. Focus on control and less brake wear — not jargon.",
    customerFacingCue:
      "In stop-and-go, try lifting earlier — the regen slows you smoothly so you use the brake less.",
    whyItConverts: "Daily-drive usability beats peak horsepower for most shoppers.",
    checklist: ["Surface streets", "One regen tip", "Confirm comfort", "Avoid feature dumping"],
  },
  {
    moment: "charging",
    title: "Charging confidence",
    model: "EV6",
    coachScript:
      "Use their commute miles. Translate 10–80% fast charge into a coffee-stop story. Offer home Level 2 as the easy default.",
    customerFacingCue:
      "For most owners, nights at home cover the week — fast DC charging is the road-trip backup, not the daily chore.",
    whyItConverts: "Neutralizes range anxiety with a routine, not a spreadsheet.",
    checklist: ["Ask commute miles", "Home charging path", "One DC fast-charge story", "No shame language"],
  },
  {
    moment: "tech_demo",
    title: "One-screen tech demo",
    model: "EV6",
    coachScript:
      "Pick one hero: curved display layout, route, or driver assist menu. Demo in under 60 seconds.",
    customerFacingCue: "I'll show you the one screen you'll actually use every day — then we can dig deeper if you want.",
    whyItConverts: "Prevents overwhelm; feels premium without intimidation.",
    checklist: ["One flow only", "Let them tap", "Stop at 60s", "Offer deeper dive"],
  },
  {
    moment: "safety",
    title: "Family / safety framing",
    model: "Telluride",
    coachScript:
      "Lead with protection outcomes, then name 1–2 systems. For families, visibility and exit assist matter more than acronyms.",
    customerFacingCue:
      "For school runs and parking lots, these assists are about giving you an extra set of eyes — not replacing you.",
    whyItConverts: "Safety is a permission structure for the purchase decision.",
    checklist: ["Outcome first", "Two features max", "Invite questions", "No fear selling"],
  },
  {
    moment: "ownership",
    title: "Warranty & ownership close-assist",
    model: "EV6",
    coachScript:
      "If they mentioned Tesla or lease-end timing, land warranty + dealer support as reassurance — then propose a clear next step.",
    customerFacingCue:
      "A lot of shoppers like knowing there's a Kia dealer relationship behind the car — warranty, software, and charging questions included.",
    whyItConverts: "Moves from product love to ownership confidence — the conversion hinge.",
    checklist: ["Mirror their concern", "One ownership proof", "Propose next step", "Log CRM note"],
  },
];

export function getTeachingLesson(input: {
  moment: TeachingMoment;
  model?: string;
}) {
  const model = input.model ? normalizeModel(input.model) : undefined;
  const exact = lessons.find(
    (l) => l.moment === input.moment && (!model || l.model === model)
  );
  if (exact) return exact;
  const byMoment = lessons.find((l) => l.moment === input.moment);
  if (byMoment) {
    return {
      ...byMoment,
      model: model ?? byMoment.model,
      note: model && model !== byMoment.model
        ? `Adapted from ${byMoment.model} teaching pattern for ${model}.`
        : undefined,
    };
  }
  return null;
}

export function listTeachingMoments() {
  return lessons.map((l) => ({
    moment: l.moment,
    title: l.title,
    model: l.model,
  }));
}

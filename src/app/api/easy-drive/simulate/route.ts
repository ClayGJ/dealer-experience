import { NextRequest } from "next/server";
import { withCors } from "@/lib/easy-drive/cors";
import { ingestEasyDriveEvent } from "@/lib/easy-drive/store";

export const runtime = "nodejs";

/** Demo: create or advance a privacy-safe Easy Drive session for Profiles. */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      customerId?: string;
      guestName?: string;
      step?: number;
      sessionId?: string;
    };

    const sessionId = body.sessionId ?? `demo_${Date.now()}`;
    const steps: Array<Parameters<typeof ingestEasyDriveEvent>[0]> = [
      {
        type: "session.start",
        sessionId,
        customerId: body.customerId ?? "cust_1001",
        guestName: body.guestName ?? null,
        vehicle: "EV6",
        phase: "intro",
      },
      {
        type: "feed",
        sessionId,
        phase: "discovery",
        entry: {
          key: "disc_ev6_interest",
          kind: "milestone",
          label: "Discovering why they're looking at the EV6",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "discovery",
        discovery: {
          mentionsLease: true,
          competitorLabel: "Tesla Model Y",
          ev6Reason: "commute + weekend trips",
        },
        entry: {
          key: "topic_lease",
          kind: "signal",
          label: "Customer asked about leasing",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "discovery",
        entry: {
          key: "disc_other_vehicles",
          kind: "milestone",
          label: "Comparing against other vehicles they've considered",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "questions",
        entry: {
          key: "pre_drive_questions",
          kind: "milestone",
          label: "Wrapping up pre-drive questions before safety",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "safety",
        entry: {
          key: "safety_check",
          kind: "milestone",
          label: "Safety briefing — seatbelt, mirrors, phone secured",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "driving",
        driveMode: "mix",
        entry: {
          key: "cust_ready_drive",
          kind: "signal",
          label: "Customer said they're ready to head out",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "driving",
        entry: {
          key: "route_directions",
          kind: "milestone",
          label: "Customer started driving",
        },
      },
      {
        type: "feed",
        sessionId,
        phase: "driving",
        entry: {
          key: "topic_range",
          kind: "signal",
          label: "Customer asked about range or charging",
        },
      },
    ];

    const step = Math.max(0, Math.min(body.step ?? 0, steps.length - 1));
    let session = null;
    for (let i = 0; i <= step; i++) {
      session = await ingestEasyDriveEvent(steps[i]);
    }

    return withCors(request, {
      session,
      sessionId,
      step,
      totalSteps: steps.length,
      done: step >= steps.length - 1,
    });
  } catch (error) {
    console.error("easy-drive simulate", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "Simulate failed" },
      { status: 500 }
    );
  }
}

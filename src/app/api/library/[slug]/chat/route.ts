import { NextRequest, NextResponse } from "next/server";
import {
  buildVehicleAskPrompt,
  demoVehicleReply,
} from "@/lib/agent/vehicle-prompt";
import { getLibraryVehicle } from "@/lib/vehicles/library";

export const runtime = "nodejs";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

type Props = { params: Promise<{ slug: string }> };

export async function POST(request: NextRequest, { params }: Props) {
  try {
    const { slug } = await params;
    const vehicle = await getLibraryVehicle(slug);
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    const body = (await request.json()) as { messages?: IncomingMessage[] };
    const messages = body.messages ?? [];
    if (!messages.length || messages[messages.length - 1]?.role !== "user") {
      return NextResponse.json(
        { error: "Last message must be from the user." },
        { status: 400 }
      );
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) {
      return NextResponse.json({
        reply: demoVehicleReply(messages[messages.length - 1].content, vehicle),
        mode: "demo",
        vehicle: { slug: vehicle.slug, name: vehicle.name, year: vehicle.year },
      });
    }

    const openaiMessages = [
      { role: "system" as const, content: buildVehicleAskPrompt(vehicle) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        messages: openaiMessages,
        temperature: 0.4,
        max_tokens: 700,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Vehicle chat OpenAI error", errText);
      return NextResponse.json(
        { error: "OpenAI request failed", detail: errText.slice(0, 400) },
        { status: 502 }
      );
    }

    const data = await response.json();
    const reply = (data.choices?.[0]?.message?.content as string | undefined) ?? "";
    if (!reply) {
      return NextResponse.json({ error: "Empty model response" }, { status: 502 });
    }

    return NextResponse.json({
      reply,
      mode: "openai",
      vehicle: { slug: vehicle.slug, name: vehicle.name, year: vehicle.year },
    });
  } catch (error) {
    console.error("Vehicle chat error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

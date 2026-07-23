import { NextRequest, NextResponse } from "next/server";
import { buildDealerAssistantPrompt } from "@/lib/agent/prompt";
import { getCustomer } from "@/lib/backbone/store";
import { executeTool, toolDefinitions } from "@/lib/tools";

export const runtime = "nodejs";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatBody = {
  messages: IncomingMessage[];
  customerId?: string;
};

type OpenAIMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
  name?: string;
};

type ToolTrace = {
  id: string;
  name: string;
  args: Record<string, unknown>;
  resultSummary: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ChatBody;
    const messages = body.messages ?? [];
    const customerId = body.customerId;
    const customer = customerId ? await getCustomer(customerId) : null;

    if (!messages.length || messages[messages.length - 1]?.role !== "user") {
      return NextResponse.json(
        { error: "Last message must be from the user." },
        { status: 400 }
      );
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    const toolTrace: ToolTrace[] = [];

    if (!openaiKey) {
      const demo = await runDemoReply(messages[messages.length - 1].content, customerId);
      return NextResponse.json(demo);
    }

    const openaiMessages: OpenAIMessage[] = [
      { role: "system", content: buildDealerAssistantPrompt(customer) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    let reply = "";
    for (let step = 0; step < 6; step++) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
          messages: openaiMessages,
          tools: toolDefinitions,
          tool_choice: "auto",
          temperature: 0.5,
          max_tokens: 900,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("OpenAI error", errText);
        return NextResponse.json(
          { error: "OpenAI request failed", detail: errText.slice(0, 400) },
          { status: 502 }
        );
      }

      const data = await response.json();
      const choice = data.choices?.[0]?.message as OpenAIMessage | undefined;
      if (!choice) {
        return NextResponse.json({ error: "Empty model response" }, { status: 502 });
      }

      const toolCalls = choice.tool_calls ?? [];
      if (!toolCalls.length) {
        reply = choice.content ?? "";
        break;
      }

      openaiMessages.push({
        role: "assistant",
        content: choice.content ?? null,
        tool_calls: toolCalls,
      });

      for (const call of toolCalls) {
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
        } catch {
          args = {};
        }
        if (customerId && !args.customerId && needsCustomer(call.function.name)) {
          args.customerId = customerId;
        }
        const { result, summary } = await executeTool(call.function.name, args);
        toolTrace.push({
          id: call.id,
          name: call.function.name,
          args,
          resultSummary: summary,
        });
        openaiMessages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      }
    }

    if (!reply) {
      reply =
        "I gathered the tool results but need another beat — try asking again, or check OPENAI configuration.";
    }

    return NextResponse.json({
      reply,
      tools: toolTrace,
      customerId: customerId ?? null,
      mode: "openai",
    });
  } catch (error) {
    console.error("Chat API error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function needsCustomer(toolName: string) {
  return [
    "get_customer_profile",
    "get_cdp_profile",
    "get_deal_status",
    "get_crm_timeline",
    "log_crm_note",
    "schedule_appointment",
    "draft_engagement_message",
  ].includes(toolName);
}

/** Offline / no-key demo path so the UI is usable out of the box. */
async function runDemoReply(userText: string, customerId?: string) {
  const tools: ToolTrace[] = [];
  const lower = userText.toLowerCase();
  const id = customerId ?? "cust_1001";

  const push = async (name: string, args: Record<string, unknown>) => {
    const { result, summary } = await executeTool(name, args);
    tools.push({
      id: `demo_${tools.length + 1}`,
      name,
      args,
      resultSummary: summary,
    });
    return result;
  };

  if (lower.includes("teach") || lower.includes("highway") || lower.includes("lesson")) {
    await push("get_teaching_lesson", { moment: "highway", model: "EV6" });
    return {
      reply:
        "Highway teach for EV6 (demo mode):\n\n1. On a calm stretch, give a 1-sentence HDA explainer.\n2. Engage assist if appropriate — hands stay ready.\n3. Go quiet and let them feel it.\n4. Ask comfort level, then log a CRM note.\n\nWant a customer SMS draft after the drive?",
      tools,
      customerId: id,
      mode: "demo",
    };
  }

  if (lower.includes("inventory") || lower.includes("stock") || lower.includes("ev6")) {
    await push("search_inventory", { model: "EV6" });
    await push("get_vehicle_info", { model: "EV6", topic: "charging" });
    return {
      reply:
        "Demo inventory + vehicle info:\n\n• EV6 GT-Line AWD demo (K26041) — strong Easy Drive unit\n• EV6 Light Long Range in stock (K26018) — lease-friendly opener\n• Charging talk track: map commute first, then home L2 + coffee-stop DC story\n\nNext step: pull CDP propensity and draft a follow-up?",
      tools,
      customerId: id,
      mode: "demo",
    };
  }

  await push("get_customer_profile", { customerId: id });
  await push("get_cdp_profile", { customerId: id });
  await push("get_deal_status", { customerId: id });
  await push("draft_engagement_message", {
    customerId: id,
    channel: "sms",
    goal: "follow_up",
    focus: "lease options after Easy Drive",
  });

  return {
    reply:
      "Conversion play for the active customer (demo mode — add OPENAI_API_KEY for full reasoning):\n\n1. They're in test_drive with lease + Model Y signals from Easy Drive.\n2. CDP propensity is high — strike while the drive is fresh.\n3. Open deal exists on EV6 GT-Line demo — confirm lease term preference.\n4. Send the drafted SMS, then schedule weekend follow-up if they reply.\n\nTry: “Teach me the city regen moment” or “What EV6 stock do we have?”",
    tools,
    customerId: id,
    mode: "demo",
  };
}

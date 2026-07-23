import {
  createAppointment,
  getActivitiesForCustomer,
  getAppointmentsForCustomer,
  getCdp,
  getCustomer,
  getDealForCustomer,
  getDealership,
  logCrmActivity,
  searchInventory,
} from "@/lib/backbone/store";
import { getTeachingLesson, listTeachingMoments } from "@/lib/knowledge/teaching";
import { getVehicleKnowledge, type VehicleTopic } from "@/lib/knowledge/vehicles";
import type { TeachingMoment } from "@/lib/types";

export const toolDefinitions = [
  {
    type: "function" as const,
    function: {
      name: "get_customer_profile",
      description:
        "Load CRM customer profile: stage, interests, competitors, signals, advisor, and notes.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string", description: "Customer id, e.g. cust_1001" },
        },
        required: ["customerId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_cdp_profile",
      description:
        "Load CDP identity graph: channels, traits, engagement score, and propensity to buy.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
        },
        required: ["customerId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "search_inventory",
      description: "Search DMS inventory by model, status, or max dealer price.",
      parameters: {
        type: "object",
        properties: {
          model: { type: "string" },
          status: {
            type: "string",
            enum: ["in_stock", "in_transit", "demo", "sold"],
          },
          maxPrice: { type: "number" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_deal_status",
      description: "Fetch open DMS deal records for a customer.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
        },
        required: ["customerId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_crm_timeline",
      description: "Get recent CRM activities and appointments for a customer.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
        },
        required: ["customerId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "log_crm_note",
      description: "Write a CRM note or log an engagement action for the customer.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
          type: {
            type: "string",
            enum: ["call", "sms", "email", "appointment", "note", "test_drive"],
          },
          subject: { type: "string" },
          body: { type: "string" },
        },
        required: ["customerId", "type", "subject", "body"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "schedule_appointment",
      description: "Create a CRM/DMS appointment for test drive, delivery, service, or follow-up.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
          type: {
            type: "string",
            enum: ["test_drive", "delivery", "service", "follow_up"],
          },
          startsAt: {
            type: "string",
            description: "ISO datetime for the appointment start",
          },
          vehicleInterest: { type: "string" },
        },
        required: ["customerId", "type", "startsAt"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_vehicle_info",
      description:
        "Vehicle information tool — approved Kia product facts and dealer talking points by model and topic.",
      parameters: {
        type: "object",
        properties: {
          model: { type: "string", description: "e.g. EV6, Telluride, Sportage" },
          topic: {
            type: "string",
            enum: [
              "performance",
              "charging",
              "comfort",
              "tech",
              "safety",
              "ownership",
              "comparison",
            ],
          },
        },
        required: ["model"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_teaching_lesson",
      description:
        "Teaching tool — coach scripts and customer cues for key conversion moments (highway ADAS, regen, charging confidence, etc.).",
      parameters: {
        type: "object",
        properties: {
          moment: {
            type: "string",
            enum: [
              "pull_out",
              "acceleration",
              "highway",
              "city",
              "charging",
              "tech_demo",
              "ownership",
              "safety",
            ],
          },
          model: { type: "string" },
        },
        required: ["moment"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "list_teaching_moments",
      description: "List available teaching moments the dealer assistant can coach.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "draft_engagement_message",
      description:
        "Draft a short SMS or email the dealer can send to engage or convert the customer. Does not send.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
          channel: { type: "string", enum: ["sms", "email"] },
          goal: {
            type: "string",
            enum: ["follow_up", "reengage", "appointment_confirm", "objection_handle", "close_assist"],
          },
          focus: { type: "string", description: "Optional focus, e.g. lease, Model Y comparison" },
        },
        required: ["customerId", "channel", "goal"],
      },
    },
  },
];

type ToolArgs = Record<string, unknown>;

function str(v: unknown, fallback = "") {
  return typeof v === "string" ? v : fallback;
}

function num(v: unknown) {
  return typeof v === "number" ? v : undefined;
}

export async function executeTool(
  name: string,
  args: ToolArgs
): Promise<{ result: unknown; summary: string }> {
  switch (name) {
    case "get_customer_profile": {
      const customer = await getCustomer(str(args.customerId));
      if (!customer) return { result: { error: "Customer not found" }, summary: "Customer not found" };
      const dealership = await getDealership();
      return {
        result: { dealership, customer },
        summary: `${customer.firstName} ${customer.lastName} · ${customer.stage}`,
      };
    }
    case "get_cdp_profile": {
      const cdp = await getCdp(str(args.customerId));
      if (!cdp) return { result: { error: "CDP profile not found" }, summary: "CDP miss" };
      return {
        result: cdp,
        summary: `Engagement ${cdp.engagementScore} · Propensity ${(cdp.propensityToBuy * 100).toFixed(0)}%`,
      };
    }
    case "search_inventory": {
      const rows = await searchInventory({
        model: str(args.model) || undefined,
        status: args.status as "in_stock" | "in_transit" | "demo" | "sold" | undefined,
        maxPrice: num(args.maxPrice),
      });
      return {
        result: { count: rows.length, vehicles: rows },
        summary: `${rows.length} vehicle(s) matched`,
      };
    }
    case "get_deal_status": {
      const rows = await getDealForCustomer(str(args.customerId));
      return {
        result: { deals: rows },
        summary: rows.length ? `${rows.length} deal(s)` : "No open deals",
      };
    }
    case "get_crm_timeline": {
      const customerId = str(args.customerId);
      const [activities, appointments] = await Promise.all([
        getActivitiesForCustomer(customerId),
        getAppointmentsForCustomer(customerId),
      ]);
      const timeline = {
        activities: activities.slice(0, 8),
        appointments,
      };
      return {
        result: timeline,
        summary: `${timeline.activities.length} activities · ${timeline.appointments.length} appts`,
      };
    }
    case "log_crm_note": {
      const activity = await logCrmActivity({
        customerId: str(args.customerId),
        type: args.type as "note",
        subject: str(args.subject),
        body: str(args.body),
        createdBy: "Dealer Assistant",
      });
      return { result: activity, summary: `Logged: ${activity.subject}` };
    }
    case "schedule_appointment": {
      const appointment = await createAppointment({
        customerId: str(args.customerId),
        type: args.type as "follow_up",
        startsAt: str(args.startsAt),
        vehicleInterest: str(args.vehicleInterest) || undefined,
      });
      return {
        result: appointment,
        summary: `Scheduled ${appointment.type} · ${appointment.startsAt}`,
      };
    }
    case "get_vehicle_info": {
      const info = getVehicleKnowledge(str(args.model), args.topic as VehicleTopic | undefined);
      return {
        result: info,
        summary: info.found
          ? `Vehicle info: ${"vehicle" in info && "model" in info.vehicle ? info.vehicle.model : str(args.model)}`
          : "Model not found",
      };
    }
    case "get_teaching_lesson": {
      const lesson = getTeachingLesson({
        moment: args.moment as TeachingMoment,
        model: str(args.model) || undefined,
      });
      if (!lesson) return { result: { error: "Unknown moment" }, summary: "No lesson" };
      return { result: lesson, summary: `Teach: ${lesson.title}` };
    }
    case "list_teaching_moments": {
      const moments = listTeachingMoments();
      return { result: { moments }, summary: `${moments.length} teaching moments` };
    }
    case "draft_engagement_message": {
      const customer = await getCustomer(str(args.customerId));
      if (!customer) return { result: { error: "Customer not found" }, summary: "Customer not found" };
      const dealership = await getDealership();
      const channel = str(args.channel, "sms");
      const goal = str(args.goal, "follow_up");
      const focus = str(args.focus);
      const interest = customer.interests[0] ?? "Kia";
      const drafts: Record<string, string> = {
        follow_up:
          channel === "sms"
            ? `Hi ${customer.firstName} — Jordan at ${dealership.name}. Great meeting you around the ${interest}. Want me to hold a weekend slot to go deeper on ${focus || "what mattered most"}?`
            : `Hi ${customer.firstName},\n\nThanks for spending time with us on the ${interest}. I put together a few next-step options around ${focus || "your priorities"} and can walk you through them whenever works.\n\n— Jordan, ${dealership.name}`,
        reengage:
          channel === "sms"
            ? `Hey ${customer.firstName}, still thinking about the ${interest}? Happy to answer one question over text — or grab 15 min this week.`
            : `Hi ${customer.firstName},\n\nChecking back in on the ${interest}. If helpful, I can send a side-by-side on ${customer.competitors[0] ?? "what you've been comparing"} vs Kia.\n\n— Jordan`,
        appointment_confirm:
          channel === "sms"
            ? `${customer.firstName}, you're set at ${dealership.name}. Reply if you need to move anything — we'll have the ${interest} ready.`
            : `Hi ${customer.firstName},\n\nConfirming your visit at ${dealership.name}. We'll have the ${interest} ready and a clear agenda so we respect your time.\n\n— Jordan`,
        objection_handle:
          channel === "sms"
            ? `Totally fair question on ${focus || "that"}. Want the short version by text, or a quick call so it doesn't feel like a brochure?`
            : `Hi ${customer.firstName},\n\nYou raised a smart point on ${focus || "ownership"}. Here's a clear take without the fluff — happy to adjust based on what matters most to you.\n\n— Jordan`,
        close_assist:
          channel === "sms"
            ? `${customer.firstName} — if helpful I can send lease/finance options for the ${interest} so you can decide with numbers in hand.`
            : `Hi ${customer.firstName},\n\nWhen you're ready, I can send clean payment scenarios for the ${interest} (including ${focus || "the structure you preferred"}) so you can decide with clarity.\n\n— Jordan, ${dealership.name}`,
      };
      const message = drafts[goal] ?? drafts.follow_up;
      return {
        result: {
          channel,
          goal,
          to: channel === "sms" ? customer.phone : customer.email,
          message,
          disclaimer: "Draft only — not sent. Review before sending from CRM.",
        },
        summary: `Drafted ${channel} · ${goal}`,
      };
    }
    default:
      return { result: { error: `Unknown tool: ${name}` }, summary: "Unknown tool" };
  }
}

export type JourneyStage =
  | "awareness"
  | "consideration"
  | "test_drive"
  | "negotiation"
  | "closing"
  | "delivery"
  | "ownership";

export type CustomerProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact: "sms" | "email" | "phone" | "in_person";
  stage: JourneyStage;
  interests: string[];
  competitors: string[];
  signals: string[];
  lastTouchAt: string;
  assignedAdvisor: string;
  notes: string[];
};

export type CdpIdentity = {
  customerId: string;
  anonymousIds: string[];
  channels: Array<{
    channel: "web" | "sms" | "email" | "voice" | "phone" | "in_store" | "easy_drive";
    lastSeenAt: string;
    events: number;
  }>;
  traits: Record<string, string | number | boolean>;
  propensityToBuy: number;
  engagementScore: number;
};

export type InventoryVehicle = {
  stockNumber: string;
  vin: string;
  year: number;
  model: string;
  trim: string;
  exteriorColor: string;
  interiorColor: string;
  msrp: number;
  dealerPrice: number;
  status: "in_stock" | "in_transit" | "demo" | "sold";
  daysOnLot: number;
  features: string[];
};

export type DealRecord = {
  dealId: string;
  customerId: string;
  stockNumber: string;
  status: "open" | "pending_finance" | "sold" | "lost";
  structure: "cash" | "finance" | "lease";
  monthlyPaymentEstimate?: number;
  tradeIn?: {
    year: number;
    make: string;
    model: string;
    estimatedValue: number;
  };
  nextAction: string;
  updatedAt: string;
};

export type CrmActivity = {
  id: string;
  customerId: string;
  type: "call" | "sms" | "email" | "appointment" | "note" | "test_drive";
  subject: string;
  body: string;
  createdAt: string;
  createdBy: string;
};

export type Appointment = {
  id: string;
  customerId: string;
  type: "test_drive" | "delivery" | "service" | "follow_up";
  startsAt: string;
  vehicleInterest?: string;
  status: "scheduled" | "completed" | "cancelled" | "no_show";
};

export type TeachingMoment =
  | "pull_out"
  | "acceleration"
  | "highway"
  | "city"
  | "charging"
  | "tech_demo"
  | "ownership"
  | "safety";

export type ChatMessage = {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  toolCallId?: string;
  name?: string;
};

export type ToolEvent = {
  id: string;
  name: string;
  args: Record<string, unknown>;
  resultSummary: string;
  at: number;
};

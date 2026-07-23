import type {
  Appointment,
  CdpIdentity,
  CrmActivity,
  CustomerProfile,
  DealRecord,
  InventoryVehicle,
} from "@/lib/types";

export const DEALERSHIP = {
  name: "South Dade Kia",
  locationLabel: "South Dade Kia in Miami",
  address: "17120 S Dixie Hwy, Miami, FL 33157",
  brand: "Kia",
} as const;

export const customers: CustomerProfile[] = [
  {
    id: "cust_1001",
    firstName: "Maya",
    lastName: "Chen",
    email: "maya.chen@email.com",
    phone: "+1 (305) 555-0142",
    preferredContact: "sms",
    stage: "test_drive",
    interests: ["EV6", "range", "fast charging", "family SUV"],
    competitors: ["Tesla Model Y", "Hyundai Ioniq 5"],
    signals: [
      "Asked about leasing",
      "Cross-shopping Model Y",
      "Prefers highway mix on test drive",
      "Came from Easy Drive conversation",
    ],
    lastTouchAt: "2026-07-22T18:40:00.000Z",
    assignedAdvisor: "Jordan Reyes",
    notes: [
      "Completed Easy Drive discovery — interested in EV6 for commute + weekend trips.",
      "Lease ending on current vehicle in ~3 months.",
    ],
  },
  {
    id: "cust_1002",
    firstName: "Andre",
    lastName: "Williams",
    email: "andre.w@email.com",
    phone: "+1 (786) 555-0198",
    preferredContact: "phone",
    stage: "consideration",
    interests: ["Telluride", "third row", "towing"],
    competitors: ["Hyundai Palisade", "Toyota Highlander"],
    signals: ["Asked about towing capacity", "Wants weekend appointment"],
    lastTouchAt: "2026-07-21T15:10:00.000Z",
    assignedAdvisor: "Sam Ortiz",
    notes: ["Family of five; comparing three-row SUVs."],
  },
  {
    id: "cust_1003",
    firstName: "Priya",
    lastName: "Nair",
    email: "priya.nair@email.com",
    phone: "+1 (954) 555-0117",
    preferredContact: "email",
    stage: "negotiation",
    interests: ["Sportage Hybrid", "fuel economy", "warranty"],
    competitors: ["Toyota RAV4 Hybrid"],
    signals: ["Requested payment options", "Trade-in appraisal pending"],
    lastTouchAt: "2026-07-22T12:05:00.000Z",
    assignedAdvisor: "Jordan Reyes",
    notes: ["Strong buyer intent; waiting on trade numbers."],
  },
];

export const cdpProfiles: Record<string, CdpIdentity> = {
  cust_1001: {
    customerId: "cust_1001",
    anonymousIds: ["anon_ed_8841", "web_9f2a"],
    channels: [
      { channel: "easy_drive", lastSeenAt: "2026-07-22T18:35:00.000Z", events: 24 },
      { channel: "web", lastSeenAt: "2026-07-20T09:12:00.000Z", events: 11 },
      { channel: "sms", lastSeenAt: "2026-07-19T16:02:00.000Z", events: 3 },
      { channel: "in_store", lastSeenAt: "2026-07-22T18:00:00.000Z", events: 1 },
    ],
    traits: {
      householdSize: 3,
      commuteMiles: 28,
      leaseEndMonth: "2026-10",
      preferredPowertrain: "EV",
      source: "Kia Easy Drive",
    },
    propensityToBuy: 0.78,
    engagementScore: 86,
  },
  cust_1002: {
    customerId: "cust_1002",
    anonymousIds: ["web_22bc"],
    channels: [
      { channel: "web", lastSeenAt: "2026-07-21T14:55:00.000Z", events: 7 },
      { channel: "phone", lastSeenAt: "2026-07-21T15:10:00.000Z", events: 1 },
    ],
    traits: {
      householdSize: 5,
      preferredBodyStyle: "3-row SUV",
      towingNeeded: true,
    },
    propensityToBuy: 0.54,
    engagementScore: 61,
  },
  cust_1003: {
    customerId: "cust_1003",
    anonymousIds: ["web_aa01", "email_441"],
    channels: [
      { channel: "email", lastSeenAt: "2026-07-22T11:40:00.000Z", events: 5 },
      { channel: "web", lastSeenAt: "2026-07-22T10:18:00.000Z", events: 14 },
      { channel: "in_store", lastSeenAt: "2026-07-18T17:30:00.000Z", events: 2 },
    ],
    traits: {
      preferredPowertrain: "Hybrid",
      tradeInIntent: true,
    },
    propensityToBuy: 0.83,
    engagementScore: 74,
  },
};

export const inventory: InventoryVehicle[] = [
  {
    stockNumber: "K26041",
    vin: "5XYP3DHC0SG123456",
    year: 2026,
    model: "EV6",
    trim: "GT-Line AWD",
    exteriorColor: "Gravity Blue",
    interiorColor: "Black",
    msrp: 56415,
    dealerPrice: 54990,
    status: "demo",
    daysOnLot: 12,
    features: [
      "Dual-motor AWD",
      "Highway Driving Assist 2",
      "Ultrawide curved display",
      "Heat pump",
      "Vehicle-to-Load (V2L)",
    ],
  },
  {
    stockNumber: "K26018",
    vin: "5XYP3DHC8SG654321",
    year: 2026,
    model: "EV6",
    trim: "Light Long Range RWD",
    exteriorColor: "Snow White Pearl",
    interiorColor: "Gray",
    msrp: 43615,
    dealerPrice: 42990,
    status: "in_stock",
    daysOnLot: 5,
    features: ["Long-range battery", "Fast DC charging", "Wireless Apple CarPlay"],
  },
  {
    stockNumber: "K25990",
    vin: "5XYP54HC2SG998877",
    year: 2026,
    model: "Telluride",
    trim: "SX Prestige",
    exteriorColor: "Ebony Black",
    interiorColor: "Navy",
    msrp: 52415,
    dealerPrice: 51200,
    status: "in_stock",
    daysOnLot: 21,
    features: ["Third-row seating", "Towing package", "Dual sunroofs", "Premium audio"],
  },
  {
    stockNumber: "K26055",
    vin: "KNDPUCAG0S7123456",
    year: 2026,
    model: "Sportage",
    trim: "Hybrid EX",
    exteriorColor: "Wolf Gray",
    interiorColor: "Black",
    msrp: 36415,
    dealerPrice: 35850,
    status: "in_transit",
    daysOnLot: 0,
    features: ["Hybrid powertrain", "Highway Driving Assist", "Panoramic display"],
  },
];

export const deals: DealRecord[] = [
  {
    dealId: "deal_501",
    customerId: "cust_1001",
    stockNumber: "K26041",
    status: "open",
    structure: "lease",
    monthlyPaymentEstimate: 589,
    nextAction: "Confirm lease term preference after Easy Drive debrief",
    updatedAt: "2026-07-22T18:45:00.000Z",
  },
  {
    dealId: "deal_488",
    customerId: "cust_1003",
    stockNumber: "K26055",
    status: "pending_finance",
    structure: "finance",
    monthlyPaymentEstimate: 412,
    tradeIn: {
      year: 2019,
      make: "Toyota",
      model: "RAV4",
      estimatedValue: 16800,
    },
    nextAction: "Send final payment options once trade appraisal locks",
    updatedAt: "2026-07-22T12:00:00.000Z",
  },
];

export const activities: CrmActivity[] = [
  {
    id: "act_1",
    customerId: "cust_1001",
    type: "test_drive",
    subject: "Easy Drive EV6 session",
    body: "Customer completed pre-drive discovery and started Easy Drive route. Signals: lease interest, Model Y comparison, highway preference.",
    createdAt: "2026-07-22T18:40:00.000Z",
    createdBy: "Easy Drive",
  },
  {
    id: "act_2",
    customerId: "cust_1001",
    type: "sms",
    subject: "Post-drive follow-up",
    body: "Draft ready: thank for Easy Drive, offer lease worksheet, invite return visit this weekend.",
    createdAt: "2026-07-22T18:50:00.000Z",
    createdBy: "Dealer Assistant",
  },
  {
    id: "act_3",
    customerId: "cust_1003",
    type: "appointment",
    subject: "Desk review",
    body: "Scheduled desk time to review Sportage Hybrid payments vs RAV4 Hybrid.",
    createdAt: "2026-07-21T19:00:00.000Z",
    createdBy: "Jordan Reyes",
  },
];

export const appointments: Appointment[] = [
  {
    id: "appt_1",
    customerId: "cust_1001",
    type: "follow_up",
    startsAt: "2026-07-25T15:00:00.000Z",
    vehicleInterest: "EV6 GT-Line",
    status: "scheduled",
  },
  {
    id: "appt_2",
    customerId: "cust_1002",
    type: "test_drive",
    startsAt: "2026-07-26T14:00:00.000Z",
    vehicleInterest: "Telluride SX Prestige",
    status: "scheduled",
  },
];

/** Mutable CRM activity log for demo writes during a session. */
const sessionActivities: CrmActivity[] = [...activities];

export function getCustomer(customerId: string) {
  return customers.find((c) => c.id === customerId) ?? null;
}

export function getCdp(customerId: string) {
  return cdpProfiles[customerId] ?? null;
}

export function searchInventory(query: {
  model?: string;
  status?: InventoryVehicle["status"];
  maxPrice?: number;
}) {
  return inventory.filter((v) => {
    if (query.model && !v.model.toLowerCase().includes(query.model.toLowerCase())) {
      return false;
    }
    if (query.status && v.status !== query.status) return false;
    if (query.maxPrice != null && v.dealerPrice > query.maxPrice) return false;
    return true;
  });
}

export function getDealForCustomer(customerId: string) {
  return deals.filter((d) => d.customerId === customerId);
}

export function getActivitiesForCustomer(customerId: string) {
  return sessionActivities
    .filter((a) => a.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getAppointmentsForCustomer(customerId: string) {
  return appointments.filter((a) => a.customerId === customerId);
}

export function logCrmActivity(input: Omit<CrmActivity, "id" | "createdAt">) {
  const activity: CrmActivity = {
    ...input,
    id: `act_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  sessionActivities.unshift(activity);
  return activity;
}

export function createAppointment(input: Omit<Appointment, "id" | "status">) {
  const appointment: Appointment = {
    ...input,
    id: `appt_${Date.now()}`,
    status: "scheduled",
  };
  appointments.push(appointment);
  return appointment;
}

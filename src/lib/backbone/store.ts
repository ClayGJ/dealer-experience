import { prisma } from "@/lib/db";
import type {
  Appointment,
  CdpIdentity,
  CrmActivity,
  CustomerProfile,
  DealRecord,
  InventoryVehicle,
  JourneyStage,
} from "@/lib/types";
import type { Prisma } from "@prisma/client";

export const FALLBACK_DEALERSHIP = {
  name: "South Dade Kia",
  locationLabel: "South Dade Kia in Miami",
  address: "17120 S Dixie Hwy, Miami, FL 33157",
  brand: "Kia",
} as const;

export type DealershipInfo = {
  name: string;
  locationLabel: string;
  address: string;
  brand: string;
};

function mapCustomer(row: {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact: string;
  stage: string;
  interests: string[];
  competitors: string[];
  signals: string[];
  notes: string[];
  lastTouchAt: Date;
  assignedAdvisor: string;
}): CustomerProfile {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    preferredContact: row.preferredContact as CustomerProfile["preferredContact"],
    stage: row.stage as JourneyStage,
    interests: row.interests,
    competitors: row.competitors,
    signals: row.signals,
    notes: row.notes,
    lastTouchAt: row.lastTouchAt.toISOString(),
    assignedAdvisor: row.assignedAdvisor,
  };
}

function mapCdp(row: {
  customerId: string;
  anonymousIds: string[];
  channels: Prisma.JsonValue;
  traits: Prisma.JsonValue;
  propensityToBuy: number;
  engagementScore: number;
}): CdpIdentity {
  return {
    customerId: row.customerId,
    anonymousIds: row.anonymousIds,
    channels: row.channels as CdpIdentity["channels"],
    traits: row.traits as CdpIdentity["traits"],
    propensityToBuy: row.propensityToBuy,
    engagementScore: row.engagementScore,
  };
}

function mapInventory(row: {
  stockNumber: string;
  vin: string;
  year: number;
  model: string;
  trim: string;
  exteriorColor: string;
  interiorColor: string;
  msrp: number;
  dealerPrice: number;
  status: string;
  daysOnLot: number;
  features: string[];
}): InventoryVehicle {
  return {
    stockNumber: row.stockNumber,
    vin: row.vin,
    year: row.year,
    model: row.model,
    trim: row.trim,
    exteriorColor: row.exteriorColor,
    interiorColor: row.interiorColor,
    msrp: row.msrp,
    dealerPrice: row.dealerPrice,
    status: row.status as InventoryVehicle["status"],
    daysOnLot: row.daysOnLot,
    features: row.features,
  };
}

function mapDeal(row: {
  dealId: string;
  customerId: string;
  stockNumber: string;
  status: string;
  structure: string;
  monthlyPaymentEstimate: number | null;
  tradeIn: Prisma.JsonValue | null;
  nextAction: string;
  updatedAt: Date;
}): DealRecord {
  return {
    dealId: row.dealId,
    customerId: row.customerId,
    stockNumber: row.stockNumber,
    status: row.status as DealRecord["status"],
    structure: row.structure as DealRecord["structure"],
    monthlyPaymentEstimate: row.monthlyPaymentEstimate ?? undefined,
    tradeIn: (row.tradeIn as DealRecord["tradeIn"]) ?? undefined,
    nextAction: row.nextAction,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapActivity(row: {
  id: string;
  customerId: string;
  type: string;
  subject: string;
  body: string;
  createdBy: string;
  createdAt: Date;
}): CrmActivity {
  return {
    id: row.id,
    customerId: row.customerId,
    type: row.type as CrmActivity["type"],
    subject: row.subject,
    body: row.body,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapAppointment(row: {
  id: string;
  customerId: string;
  type: string;
  startsAt: Date;
  vehicleInterest: string | null;
  status: string;
}): Appointment {
  return {
    id: row.id,
    customerId: row.customerId,
    type: row.type as Appointment["type"],
    startsAt: row.startsAt.toISOString(),
    vehicleInterest: row.vehicleInterest ?? undefined,
    status: row.status as Appointment["status"],
  };
}

export async function getDealership(): Promise<DealershipInfo> {
  const row = await prisma.dealership.findUnique({ where: { id: "default" } });
  if (!row) return { ...FALLBACK_DEALERSHIP };
  return {
    name: row.name,
    locationLabel: row.locationLabel,
    address: row.address,
    brand: row.brand,
  };
}

/** @deprecated Use getDealership() — kept for sync prompt builders that call once. */
export const DEALERSHIP = FALLBACK_DEALERSHIP;

export async function listCustomers(): Promise<CustomerProfile[]> {
  const rows = await prisma.customer.findMany({
    orderBy: { lastTouchAt: "desc" },
  });
  return rows.map(mapCustomer);
}

export async function getCustomer(customerId: string) {
  const row = await prisma.customer.findUnique({ where: { id: customerId } });
  return row ? mapCustomer(row) : null;
}

export async function getCdp(customerId: string) {
  const row = await prisma.cdpProfile.findUnique({ where: { customerId } });
  return row ? mapCdp(row) : null;
}

export async function searchInventory(query: {
  model?: string;
  status?: InventoryVehicle["status"];
  maxPrice?: number;
}) {
  const rows = await prisma.inventoryVehicle.findMany({
    where: {
      ...(query.model
        ? { model: { contains: query.model, mode: "insensitive" } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.maxPrice != null ? { dealerPrice: { lte: query.maxPrice } } : {}),
    },
    orderBy: { daysOnLot: "asc" },
  });
  return rows.map(mapInventory);
}

export async function getDealForCustomer(customerId: string) {
  const rows = await prisma.deal.findMany({
    where: { customerId },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(mapDeal);
}

export async function getActivitiesForCustomer(customerId: string) {
  const rows = await prisma.crmActivity.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapActivity);
}

export async function getAppointmentsForCustomer(customerId: string) {
  const rows = await prisma.appointment.findMany({
    where: { customerId },
    orderBy: { startsAt: "asc" },
  });
  return rows.map(mapAppointment);
}

export async function logCrmActivity(input: Omit<CrmActivity, "id" | "createdAt">) {
  const row = await prisma.crmActivity.create({
    data: {
      customerId: input.customerId,
      type: input.type,
      subject: input.subject,
      body: input.body,
      createdBy: input.createdBy,
    },
  });
  return mapActivity(row);
}

export async function createAppointment(input: Omit<Appointment, "id" | "status">) {
  const row = await prisma.appointment.create({
    data: {
      customerId: input.customerId,
      type: input.type,
      startsAt: new Date(input.startsAt),
      vehicleInterest: input.vehicleInterest,
      status: "scheduled",
    },
  });
  return mapAppointment(row);
}

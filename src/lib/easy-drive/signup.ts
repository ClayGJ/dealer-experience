import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { logCrmActivity } from "@/lib/backbone/store";
import type { Prisma } from "@prisma/client";

export type TestDriveRequestStatus = "pending" | "approved" | "declined";

export type TestDriveRequestRecord = {
  id: string;
  token: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact: string;
  vehicleInterest: string;
  preferredStartsAt: string | null;
  notes: string | null;
  status: TestDriveRequestStatus;
  customerId: string | null;
  appointmentId: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateTestDriveRequestInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact?: string;
  vehicleInterest?: string;
  preferredStartsAt?: string | null;
  notes?: string | null;
};

function mapRequest(row: {
  id: string;
  token: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContact: string;
  vehicleInterest: string;
  preferredStartsAt: Date | null;
  notes: string | null;
  status: string;
  customerId: string | null;
  appointmentId: string | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}): TestDriveRequestRecord {
  return {
    id: row.id,
    token: row.token,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    preferredContact: row.preferredContact,
    vehicleInterest: row.vehicleInterest,
    preferredStartsAt: row.preferredStartsAt?.toISOString() ?? null,
    notes: row.notes,
    status: row.status as TestDriveRequestStatus,
    customerId: row.customerId,
    appointmentId: row.appointmentId,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    reviewedBy: row.reviewedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function newToken() {
  return randomBytes(18).toString("base64url");
}

function newCustomerId() {
  return `cust_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`;
}

export async function createTestDriveRequest(input: CreateTestDriveRequestInput) {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  if (!firstName || !lastName || !email || !phone) {
    throw new Error("firstName, lastName, email, and phone are required");
  }

  const row = await prisma.testDriveRequest.create({
    data: {
      token: newToken(),
      firstName,
      lastName,
      email,
      phone,
      preferredContact: input.preferredContact?.trim() || "sms",
      vehicleInterest: input.vehicleInterest?.trim() || "EV6",
      preferredStartsAt: input.preferredStartsAt
        ? new Date(input.preferredStartsAt)
        : null,
      notes: input.notes?.trim() || null,
      status: "pending",
    },
  });

  return mapRequest(row);
}

export async function listTestDriveRequests(opts?: {
  status?: TestDriveRequestStatus;
  limit?: number;
}) {
  const rows = await prisma.testDriveRequest.findMany({
    where: opts?.status ? { status: opts.status } : undefined,
    orderBy: { createdAt: "desc" },
    take: opts?.limit ?? 50,
  });
  return rows.map(mapRequest);
}

export async function getTestDriveRequestByToken(token: string) {
  const row = await prisma.testDriveRequest.findUnique({ where: { token } });
  return row ? mapRequest(row) : null;
}

export async function getTestDriveRequestById(id: string) {
  const row = await prisma.testDriveRequest.findUnique({ where: { id } });
  return row ? mapRequest(row) : null;
}

export async function approveTestDriveRequest(
  id: string,
  opts?: {
    startsAt?: string | null;
    reviewedBy?: string;
    assignedAdvisor?: string;
  }
) {
  const existing = await prisma.testDriveRequest.findUnique({ where: { id } });
  if (!existing) throw new Error("Request not found");
  if (existing.status === "approved") return mapRequest(existing);
  if (existing.status === "declined") {
    throw new Error("Request was already declined");
  }

  const startsAt = opts?.startsAt
    ? new Date(opts.startsAt)
    : existing.preferredStartsAt ??
      new Date(Date.now() + 24 * 60 * 60 * 1000);
  const advisor = opts?.assignedAdvisor ?? "Floor advisor";
  const customerId = newCustomerId();
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    await tx.customer.create({
      data: {
        id: customerId,
        firstName: existing.firstName,
        lastName: existing.lastName,
        email: existing.email,
        phone: existing.phone,
        preferredContact: existing.preferredContact,
        stage: "test_drive",
        interests: [existing.vehicleInterest],
        competitors: [],
        signals: ["Easy Drive web signup"],
        notes: existing.notes
          ? [`Signup note: ${existing.notes}`]
          : ["Signed up via Easy Drive web"],
        lastTouchAt: now,
        assignedAdvisor: advisor,
      },
    });

    await tx.cdpProfile.create({
      data: {
        customerId,
        anonymousIds: [`web_${existing.token}`],
        channels: [
          {
            channel: "web",
            lastSeenAt: now.toISOString(),
            events: 1,
          },
          {
            channel: "easy_drive",
            lastSeenAt: now.toISOString(),
            events: 0,
          },
        ] as Prisma.InputJsonValue,
        traits: {
          source: "easy_drive_signup",
          vehicleInterest: existing.vehicleInterest,
        },
        propensityToBuy: 0.55,
        engagementScore: 40,
      },
    });

    const appointment = await tx.appointment.create({
      data: {
        customerId,
        type: "test_drive",
        startsAt,
        vehicleInterest: existing.vehicleInterest,
        status: "scheduled",
      },
    });

    const updated = await tx.testDriveRequest.update({
      where: { id },
      data: {
        status: "approved",
        customerId,
        appointmentId: appointment.id,
        reviewedAt: now,
        reviewedBy: opts?.reviewedBy ?? advisor,
      },
    });

    await tx.crmActivity.create({
      data: {
        customerId,
        type: "appointment",
        subject: "Easy Drive approved",
        body: `Web signup approved for ${existing.vehicleInterest} test drive on ${startsAt.toLocaleString()}.`,
        createdBy: opts?.reviewedBy ?? advisor,
      },
    });

    return updated;
  });

  return mapRequest(result);
}

export async function declineTestDriveRequest(
  id: string,
  opts?: { reviewedBy?: string; reason?: string }
) {
  const existing = await prisma.testDriveRequest.findUnique({ where: { id } });
  if (!existing) throw new Error("Request not found");
  if (existing.status === "declined") return mapRequest(existing);
  if (existing.status === "approved") {
    throw new Error("Request was already approved");
  }

  const row = await prisma.testDriveRequest.update({
    where: { id },
    data: {
      status: "declined",
      reviewedAt: new Date(),
      reviewedBy: opts?.reviewedBy ?? "Floor advisor",
      notes: opts?.reason
        ? [existing.notes, `Decline: ${opts.reason}`].filter(Boolean).join("\n")
        : existing.notes,
    },
  });

  return mapRequest(row);
}

/** Public-safe payload for the Easy Drive status page. */
export function publicSignupStatus(req: TestDriveRequestRecord) {
  return {
    token: req.token,
    status: req.status,
    firstName: req.firstName,
    vehicleInterest: req.vehicleInterest,
    preferredStartsAt: req.preferredStartsAt,
    customerId: req.status === "approved" ? req.customerId : null,
    reviewedAt: req.reviewedAt,
  };
}

export async function writeSessionSummaryToCrm(params: {
  customerId: string;
  sessionId: string;
  vehicle: string;
  summary: string;
  discovery?: Record<string, unknown> | null;
}) {
  const discoveryBits: string[] = [];
  const d = params.discovery;
  if (d) {
    if (typeof d.competitorLabel === "string" && d.competitorLabel) {
      discoveryBits.push(`Compared vs ${d.competitorLabel}`);
    }
    if (d.mentionsLease === true) discoveryBits.push("Lease interest");
    if (typeof d.ev6Reason === "string" && d.ev6Reason) {
      discoveryBits.push(`EV6 interest noted`);
    }
  }

  const body = [
    params.summary.trim(),
    discoveryBits.length ? `\nSignals: ${discoveryBits.join(" · ")}` : "",
    `\nSession: ${params.sessionId}`,
  ]
    .filter(Boolean)
    .join("");

  return logCrmActivity({
    customerId: params.customerId,
    type: "test_drive",
    subject: `${params.vehicle} Easy Drive summary`,
    body,
    createdBy: "Easy Drive",
  });
}

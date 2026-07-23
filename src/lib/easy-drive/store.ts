import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import {
  DEFAULT_EASY_DRIVE_CONTENT,
  type EasyDriveContent,
  type EasyDriveControlCommand,
  type EasyDriveDiscovery,
  type EasyDriveSessionRecord,
  type IngestEasyDriveEvent,
} from "@/lib/easy-drive/types";
import { writeSessionSummaryToCrm } from "@/lib/easy-drive/signup";

export * from "@/lib/easy-drive/types";

function mapSession(
  row: {
    id: string;
    dealerId: string;
    customerId: string | null;
    guestName: string | null;
    vehicle: string;
    status: string;
    phase: string;
    driveMode: string | null;
    discovery: Prisma.JsonValue | null;
    summary?: string | null;
    pendingControls: Prisma.JsonValue;
    startedAt: Date;
    updatedAt: Date;
    endedAt: Date | null;
    feed?: Array<{
      id: string;
      kind: string;
      label: string;
      key: string;
      at: Date;
    }>;
    customer?: {
      id: string;
      firstName: string;
      lastName: string;
      stage: string;
      assignedAdvisor: string;
    } | null;
  }
): EasyDriveSessionRecord {
  return {
    id: row.id,
    dealerId: row.dealerId,
    customerId: row.customerId,
    guestName: row.guestName,
    vehicle: row.vehicle,
    status: row.status,
    phase: row.phase,
    driveMode: row.driveMode,
    discovery: (row.discovery as EasyDriveDiscovery | null) ?? null,
    summary: row.summary ?? null,
    pendingControls: (row.pendingControls as EasyDriveControlCommand[]) ?? [],
    startedAt: row.startedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    feed: (row.feed ?? []).map((e) => ({
      id: e.id,
      kind: e.kind,
      label: e.label,
      key: e.key,
      at: e.at.toISOString(),
    })),
    customer: row.customer ?? null,
  };
}

function buildSummaryFromFeed(
  feed: Array<{ kind: string; label: string }>,
  phase?: string | null,
  driveMode?: string | null
) {
  const lines: string[] = [];
  if (phase) lines.push(`Stage: ${phase}`);
  if (driveMode) lines.push(`Route preference: ${driveMode}`);
  const timeline = feed.filter((e) => e.kind === "milestone" || e.kind === "signal");
  if (timeline.length) {
    lines.push("");
    lines.push("Timeline:");
    for (const e of timeline) lines.push(`• ${e.label}`);
  }
  return lines.join("\n").trim();
}

export async function getEasyDriveContent(): Promise<EasyDriveContent> {
  const row = await prisma.easyDriveContentConfig.findUnique({
    where: { id: "default" },
  });
  if (!row) return DEFAULT_EASY_DRIVE_CONTENT;
  return {
    ...DEFAULT_EASY_DRIVE_CONTENT,
    ...(row.content as Partial<EasyDriveContent>),
    profile: {
      ...DEFAULT_EASY_DRIVE_CONTENT.profile,
      ...((row.content as Partial<EasyDriveContent>).profile ?? {}),
    },
  };
}

export async function saveEasyDriveContent(
  content: EasyDriveContent,
  updatedBy?: string
) {
  const row = await prisma.easyDriveContentConfig.upsert({
    where: { id: "default" },
    create: { id: "default", content, updatedBy },
    update: { content, updatedBy },
  });
  return {
    ...DEFAULT_EASY_DRIVE_CONTENT,
    ...(row.content as Partial<EasyDriveContent>),
    profile: {
      ...DEFAULT_EASY_DRIVE_CONTENT.profile,
      ...((row.content as Partial<EasyDriveContent>).profile ?? {}),
    },
  };
}

export async function listEasyDriveSessions(opts?: {
  status?: string;
  limit?: number;
}) {
  const rows = await prisma.easyDriveSession.findMany({
    where: opts?.status ? { status: opts.status } : undefined,
    orderBy: { updatedAt: "desc" },
    take: opts?.limit ?? 40,
    include: {
      feed: { orderBy: { at: "asc" }, take: 80 },
    },
  });

  const customerIds = [
    ...new Set(rows.map((r) => r.customerId).filter(Boolean) as string[]),
  ];
  const customers = customerIds.length
    ? await prisma.customer.findMany({
        where: { id: { in: customerIds } },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          stage: true,
          assignedAdvisor: true,
        },
      })
    : [];
  const byId = new Map(customers.map((c) => [c.id, c]));

  return rows.map((r) =>
    mapSession({
      ...r,
      customer: r.customerId ? byId.get(r.customerId) ?? null : null,
    })
  );
}

export async function getEasyDriveSession(id: string) {
  const row = await prisma.easyDriveSession.findUnique({
    where: { id },
    include: { feed: { orderBy: { at: "asc" } } },
  });
  if (!row) return null;
  const customer = row.customerId
    ? await prisma.customer.findUnique({
        where: { id: row.customerId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          stage: true,
          assignedAdvisor: true,
        },
      })
    : null;
  return mapSession({ ...row, customer });
}

export async function ingestEasyDriveEvent(event: IngestEasyDriveEvent) {
  const now = new Date();

  if (event.type === "session.start") {
    await prisma.easyDriveSession.upsert({
      where: { id: event.sessionId },
      create: {
        id: event.sessionId,
        dealerId: event.dealerId ?? "default",
        customerId: event.customerId ?? null,
        guestName: event.guestName ?? null,
        vehicle: event.vehicle ?? "EV6",
        status: "active",
        phase: event.phase ?? "intro",
        driveMode: event.driveMode ?? null,
        discovery: event.discovery ?? undefined,
        startedAt: now,
      },
      update: {
        status: "active",
        customerId: event.customerId ?? undefined,
        guestName: event.guestName ?? undefined,
        vehicle: event.vehicle ?? undefined,
        phase: event.phase ?? "intro",
        driveMode: event.driveMode ?? undefined,
        discovery: event.discovery ?? undefined,
        endedAt: null,
      },
    });

    await prisma.easyDriveFeedEntry.upsert({
      where: {
        sessionId_key: { sessionId: event.sessionId, key: "session_started" },
      },
      create: {
        sessionId: event.sessionId,
        kind: "system",
        label: "Easy Drive started",
        key: "session_started",
        at: now,
      },
      update: {},
    });

    if (event.customerId) {
      await prisma.customer
        .update({
          where: { id: event.customerId },
          data: { stage: "test_drive", lastTouchAt: now },
        })
        .catch(() => null);
    }

    return getEasyDriveSession(event.sessionId);
  }

  if (event.type === "session.end") {
    const existing = await prisma.easyDriveSession.findUnique({
      where: { id: event.sessionId },
      include: { feed: { orderBy: { at: "asc" } } },
    });

    const summary =
      event.summary?.trim() ||
      (existing
        ? buildSummaryFromFeed(
            existing.feed,
            event.phase ?? existing.phase,
            event.driveMode ?? existing.driveMode
          )
        : "") ||
      null;

    await prisma.easyDriveSession.update({
      where: { id: event.sessionId },
      data: {
        status: "ended",
        phase: event.phase ?? undefined,
        driveMode: event.driveMode ?? undefined,
        discovery: event.discovery ?? undefined,
        summary,
        endedAt: now,
      },
    });
    await prisma.easyDriveFeedEntry.upsert({
      where: {
        sessionId_key: { sessionId: event.sessionId, key: "session_ended" },
      },
      create: {
        sessionId: event.sessionId,
        kind: "system",
        label: "Easy Drive ended",
        key: "session_ended",
        at: now,
      },
      update: {},
    });

    const customerId = event.customerId ?? existing?.customerId;
    if (customerId && summary) {
      await writeSessionSummaryToCrm({
        customerId,
        sessionId: event.sessionId,
        vehicle: event.vehicle ?? existing?.vehicle ?? "EV6",
        summary,
        discovery:
          (event.discovery as Record<string, unknown> | null | undefined) ??
          (existing?.discovery as Record<string, unknown> | null) ??
          null,
      }).catch((err) => console.warn("CRM summary write failed", err));
    }

    return getEasyDriveSession(event.sessionId);
  }

  await prisma.easyDriveSession.upsert({
    where: { id: event.sessionId },
    create: {
      id: event.sessionId,
      dealerId: event.dealerId ?? "default",
      customerId: event.customerId ?? null,
      guestName: event.guestName ?? null,
      vehicle: event.vehicle ?? "EV6",
      status: "active",
      phase: event.phase ?? "intro",
      driveMode: event.driveMode ?? null,
      discovery: event.discovery ?? undefined,
    },
    update: {
      ...(event.phase ? { phase: event.phase } : {}),
      ...(event.driveMode !== undefined ? { driveMode: event.driveMode } : {}),
      ...(event.discovery !== undefined
        ? { discovery: event.discovery ?? undefined }
        : {}),
      ...(event.customerId !== undefined
        ? { customerId: event.customerId }
        : {}),
      ...(event.guestName !== undefined ? { guestName: event.guestName } : {}),
      ...(event.vehicle ? { vehicle: event.vehicle } : {}),
      status: "active",
    },
  });

  if (event.entry) {
    const key =
      event.entry.key ??
      `feed_${event.entry.label.slice(0, 40)}_${event.entry.at ?? now.getTime()}`;
    await prisma.easyDriveFeedEntry.upsert({
      where: { sessionId_key: { sessionId: event.sessionId, key } },
      create: {
        sessionId: event.sessionId,
        kind: event.entry.kind,
        label: event.entry.label,
        key,
        at: event.entry.at ? new Date(event.entry.at) : now,
      },
      update: {
        label: event.entry.label,
        kind: event.entry.kind,
      },
    });

    const session = await prisma.easyDriveSession.findUnique({
      where: { id: event.sessionId },
    });
    if (session?.customerId && event.entry.kind === "signal") {
      const customer = await prisma.customer.findUnique({
        where: { id: session.customerId },
      });
      if (customer && !customer.signals.includes(event.entry.label)) {
        await prisma.customer.update({
          where: { id: customer.id },
          data: {
            signals: [...customer.signals, event.entry.label].slice(-12),
            lastTouchAt: now,
          },
        });
      }
    }
  }

  return getEasyDriveSession(event.sessionId);
}

export async function enqueueSessionControl(
  sessionId: string,
  command: Omit<EasyDriveControlCommand, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  }
) {
  const session = await prisma.easyDriveSession.findUnique({
    where: { id: sessionId },
  });
  if (!session) return null;
  const pending = (session.pendingControls as EasyDriveControlCommand[]) ?? [];
  const next: EasyDriveControlCommand = {
    id: command.id ?? `ctl_${Date.now()}`,
    type: command.type,
    text: command.text,
    createdAt: command.createdAt ?? new Date().toISOString(),
  };
  await prisma.easyDriveSession.update({
    where: { id: sessionId },
    data: { pendingControls: [...pending, next] },
  });
  await prisma.easyDriveFeedEntry.create({
    data: {
      sessionId,
      kind: "control",
      label: `Dealer sent: ${command.text.slice(0, 80)}`,
      key: `control_${next.id}`,
      at: new Date(),
    },
  });
  return getEasyDriveSession(sessionId);
}

export async function drainSessionControls(sessionId: string) {
  const session = await prisma.easyDriveSession.findUnique({
    where: { id: sessionId },
  });
  if (!session) return [] as EasyDriveControlCommand[];
  const pending = (session.pendingControls as EasyDriveControlCommand[]) ?? [];
  if (pending.length) {
    await prisma.easyDriveSession.update({
      where: { id: sessionId },
      data: { pendingControls: [] },
    });
  }
  return pending;
}

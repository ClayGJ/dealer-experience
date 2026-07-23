import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  approveTestDriveRequest,
  declineTestDriveRequest,
  getTestDriveRequestById,
  getTestDriveRequestByToken,
  publicSignupStatus,
} from "@/lib/easy-drive/signup";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const row =
      (await getTestDriveRequestByToken(id)) ??
      (await getTestDriveRequestById(id));
    if (!row) {
      return withCors(request, { error: "Not found" }, { status: 404 });
    }
    const full = request.nextUrl.searchParams.get("full") === "1";
    return withCors(request, {
      request: full ? row : publicSignupStatus(row),
    });
  } catch (error) {
    console.error("get signup", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "Lookup failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      action?: "approve" | "decline";
      startsAt?: string | null;
      reviewedBy?: string;
      reason?: string;
    };

    const existing =
      (await getTestDriveRequestById(id)) ??
      (await getTestDriveRequestByToken(id));
    if (!existing) {
      return withCors(request, { error: "Not found" }, { status: 404 });
    }

    if (body.action === "approve") {
      const updated = await approveTestDriveRequest(existing.id, {
        startsAt: body.startsAt,
        reviewedBy: body.reviewedBy,
      });
      return withCors(request, {
        request: updated,
        message: "Approved — customer can start Easy Drive with their customerId.",
      });
    }

    if (body.action === "decline") {
      const updated = await declineTestDriveRequest(existing.id, {
        reviewedBy: body.reviewedBy,
        reason: body.reason,
      });
      return withCors(request, { request: updated });
    }

    return withCors(
      request,
      { error: "action must be approve or decline" },
      { status: 400 }
    );
  } catch (error) {
    console.error("patch signup", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "Update failed" },
      { status: 400 }
    );
  }
}

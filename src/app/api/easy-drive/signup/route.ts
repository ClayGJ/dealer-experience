import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  createTestDriveRequest,
  listTestDriveRequests,
  publicSignupStatus,
  type CreateTestDriveRequestInput,
  type TestDriveRequestStatus,
} from "@/lib/easy-drive/signup";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status") as
      | TestDriveRequestStatus
      | null;
    const requests = await listTestDriveRequests({
      status: status ?? undefined,
      limit: 80,
    });
    return withCors(request, { requests });
  } catch (error) {
    console.error("list signup", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "List failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateTestDriveRequestInput;
    const created = await createTestDriveRequest(body);
    return withCors(
      request,
      {
        request: publicSignupStatus(created),
        message: "Request received — a dealer will confirm your Easy Drive.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("create signup", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "Signup failed" },
      { status: 400 }
    );
  }
}

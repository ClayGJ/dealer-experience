import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import { listEasyDriveSessions } from "@/lib/easy-drive/store";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status") ?? undefined;
    const sessions = await listEasyDriveSessions({
      status: status === "all" ? undefined : status ?? undefined,
      limit: 50,
    });
    // Default: active first, then recent ended — if no status filter, return mix
    const mixed =
      status != null
        ? sessions
        : [
            ...sessions.filter((s) => s.status === "active"),
            ...sessions.filter((s) => s.status !== "active"),
          ];
    return withCors(request, { sessions: mixed });
  } catch (error) {
    console.error("easy-drive sessions list", error);
    return withCors(
      request,
      { error: "Failed to list sessions" },
      { status: 500 }
    );
  }
}

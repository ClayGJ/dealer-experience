import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  ingestEasyDriveEvent,
  type IngestEasyDriveEvent,
} from "@/lib/easy-drive/store";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as IngestEasyDriveEvent;
    if (!body.sessionId || !body.type) {
      return withCors(
        request,
        { error: "sessionId and type are required" },
        { status: 400 }
      );
    }
    const session = await ingestEasyDriveEvent(body);
    return withCors(request, { session });
  } catch (error) {
    console.error("easy-drive ingest", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "Ingest failed" },
      { status: 500 }
    );
  }
}

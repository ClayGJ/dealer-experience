import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  drainSessionControls,
  enqueueSessionControl,
  getEasyDriveSession,
} from "@/lib/easy-drive/store";

export const runtime = "nodejs";

type Props = { params: Promise<{ id: string }> };

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function GET(request: NextRequest, { params }: Props) {
  try {
    const { id } = await params;
    const drain = request.nextUrl.searchParams.get("drainControls") === "1";
    const session = await getEasyDriveSession(id);
    if (!session) {
      return withCors(request, { error: "Not found" }, { status: 404 });
    }
    const controls = drain ? await drainSessionControls(id) : [];
    return withCors(request, { session, controls });
  } catch (error) {
    console.error("easy-drive session get", error);
    return withCors(request, { error: "Failed to load session" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: Props) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      type?: "nudge" | "say" | "end";
      text?: string;
    };
    if (!body.type || !body.text?.trim()) {
      return withCors(
        request,
        { error: "type and text are required" },
        { status: 400 }
      );
    }
    const session = await enqueueSessionControl(id, {
      type: body.type,
      text: body.text.trim(),
    });
    if (!session) {
      return withCors(request, { error: "Not found" }, { status: 404 });
    }
    return withCors(request, { session });
  } catch (error) {
    console.error("easy-drive session control", error);
    return withCors(request, { error: "Failed to queue control" }, { status: 500 });
  }
}

import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  DEFAULT_EASY_DRIVE_CONTENT,
  getEasyDriveContent,
  saveEasyDriveContent,
  type EasyDriveContent,
} from "@/lib/easy-drive/store";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

export async function GET(request: NextRequest) {
  try {
    const content = await getEasyDriveContent();
    return withCors(request, { content });
  } catch (error) {
    console.error("easy-drive content get", error);
    return withCors(request, { content: DEFAULT_EASY_DRIVE_CONTENT });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { content?: EasyDriveContent };
    if (!body.content?.profile) {
      return withCors(request, { error: "content.profile is required" }, { status: 400 });
    }
    const content = await saveEasyDriveContent({
      vehicle: body.content.vehicle || DEFAULT_EASY_DRIVE_CONTENT.vehicle,
      profile: {
        ...DEFAULT_EASY_DRIVE_CONTENT.profile,
        ...body.content.profile,
      },
    });
    return withCors(request, { content });
  } catch (error) {
    console.error("easy-drive content save", error);
    return withCors(request, { error: "Failed to save content" }, { status: 500 });
  }
}

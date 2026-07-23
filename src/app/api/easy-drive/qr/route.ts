import QRCode from "qrcode";
import { NextRequest } from "next/server";
import { corsPreflight, withCors } from "@/lib/easy-drive/cors";
import {
  easyDriveSignupUrl,
  easyDriveStartUrl,
} from "@/lib/easy-drive/urls";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return corsPreflight(request);
}

/**
 * GET /api/easy-drive/qr?customerId=…  → start-drive QR for that profile
 * GET /api/easy-drive/qr?kind=signup   → walk-up signup / profile-creation QR
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const customerId = searchParams.get("customerId");
    const kind = searchParams.get("kind");

    let url: string;
    let label: string;

    if (kind === "signup") {
      url = easyDriveSignupUrl();
      label = "Create Easy Drive profile";
    } else if (customerId) {
      url = easyDriveStartUrl(customerId);
      label = "Start Easy Drive";
    } else {
      return withCors(
        request,
        { error: "customerId or kind=signup required" },
        { status: 400 }
      );
    }

    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 280,
      margin: 1,
      color: { dark: "#05141F", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    });

    return withCors(request, { url, label, qrDataUrl, customerId });
  } catch (error) {
    console.error("qr", error);
    return withCors(
      request,
      { error: error instanceof Error ? error.message : "QR failed" },
      { status: 500 }
    );
  }
}

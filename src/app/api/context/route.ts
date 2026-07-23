import { NextResponse } from "next/server";
import {
  getActivitiesForCustomer,
  getAppointmentsForCustomer,
  getCdp,
  getCustomer,
  getDealForCustomer,
  getDealership,
  listCustomers,
} from "@/lib/backbone/store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customers = await listCustomers();
    const requestedId = searchParams.get("customerId") ?? customers[0]?.id;
    const customer =
      (requestedId ? await getCustomer(requestedId) : null) ?? customers[0] ?? null;

    if (!customer) {
      return NextResponse.json({ error: "No customers" }, { status: 404 });
    }

    const [dealership, cdp, deals, activities, appointments] = await Promise.all([
      getDealership(),
      getCdp(customer.id),
      getDealForCustomer(customer.id),
      getActivitiesForCustomer(customer.id),
      getAppointmentsForCustomer(customer.id),
    ]);

    const { easyDriveStartUrl } = await import("@/lib/easy-drive/urls");

    return NextResponse.json({
      dealership,
      customers: customers.map((c) => ({
        id: c.id,
        name: `${c.firstName} ${c.lastName}`,
        stage: c.stage,
        interests: c.interests,
        driveStartUrl: easyDriveStartUrl(c.id),
      })),
      customer,
      cdp,
      deals,
      activities: activities.slice(0, 8),
      appointments,
      driveStartUrl: easyDriveStartUrl(customer.id),
      source: "neon",
    });
  } catch (error) {
    console.error("Context API error", error);
    return NextResponse.json(
      { error: "Failed to load customer context from database" },
      { status: 500 }
    );
  }
}

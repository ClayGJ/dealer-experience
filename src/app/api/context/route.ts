import { NextResponse } from "next/server";
import {
  customers,
  getActivitiesForCustomer,
  getAppointmentsForCustomer,
  getCdp,
  getDealForCustomer,
  DEALERSHIP,
} from "@/lib/backbone/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get("customerId") ?? customers[0]?.id;

  const customer = customers.find((c) => c.id === customerId) ?? customers[0];
  if (!customer) {
    return NextResponse.json({ error: "No customers" }, { status: 404 });
  }

  return NextResponse.json({
    dealership: DEALERSHIP,
    customers: customers.map((c) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      stage: c.stage,
      interests: c.interests,
    })),
    customer,
    cdp: getCdp(customer.id),
    deals: getDealForCustomer(customer.id),
    activities: getActivitiesForCustomer(customer.id).slice(0, 6),
    appointments: getAppointmentsForCustomer(customer.id),
  });
}

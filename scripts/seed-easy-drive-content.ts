import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

async function main() {
  const cs =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL;
  if (!cs) throw new Error("Missing DATABASE_URL");
  const prisma = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: cs }),
  });
  await prisma.easyDriveContentConfig.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      content: {
        vehicle: "EV6",
        profile: {
          dealershipLabel: "South Dade Kia in Miami",
          welcomeLine:
            "Welcome to South Dade Kia in Miami — great to have you here for the EV6 Easy Drive!",
          discoveryEv6Prompt: "What's got you looking at the EV6?",
          discoveryOtherPrompt: "Have you looked at any other vehicles?",
        },
      },
      updatedBy: "bootstrap",
    },
    update: {},
  });
  console.log("Easy Drive content config ready");
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

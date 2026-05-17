import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ALERT_TYPES = [
  { name: "DEXPAID", description: "DexScreener paid token profile (tokenProfile)." },
  { name: "DEXADS", description: "DexScreener ads purchased for this token (tokenAd)." },
  { name: "DEXBOOST", description: "DexScreener boosted tokens." },
  { name: "CTO", description: "Community Takeover (communityTakeover)." },
];

async function main() {
  for (const t of ALERT_TYPES) {
    await prisma.alertType.upsert({
      where: { name: t.name },
      update: { description: t.description },
      create: t,
    });
  }
  console.log(`Seeded ${ALERT_TYPES.length} alert types`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

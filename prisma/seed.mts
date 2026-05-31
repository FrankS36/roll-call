import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adapter = new PrismaBetterSqlite3({ url: "file:" + path.join(__dirname, "dev.db") });
const prisma = new PrismaClient({ adapter });

async function main() {
  const officers = await Promise.all([
    prisma.officer.create({ data: { name: "J. Martinez", badgeNumber: "1042", defaultAssignment: "Beat 1" } }),
    prisma.officer.create({ data: { name: "R. Thompson", badgeNumber: "1087", defaultAssignment: "Beat 2" } }),
    prisma.officer.create({ data: { name: "K. Washington", badgeNumber: "1103", defaultAssignment: "Beat 3" } }),
    prisma.officer.create({ data: { name: "D. Chen", badgeNumber: "1156", defaultAssignment: "Beat 4" } }),
    prisma.officer.create({ data: { name: "M. O'Brien", badgeNumber: "1201", defaultAssignment: "Traffic" } }),
    prisma.officer.create({ data: { name: "S. Patel", badgeNumber: "1234", defaultAssignment: "Beat 5" } }),
    prisma.officer.create({ data: { name: "L. Garcia", badgeNumber: "1267", defaultAssignment: "Beat 6" } }),
    prisma.officer.create({ data: { name: "A. Johnson", badgeNumber: "1289", defaultAssignment: "K9" } }),
    prisma.officer.create({ data: { name: "T. Williams", badgeNumber: "1312", defaultAssignment: "Beat 7" } }),
    prisma.officer.create({ data: { name: "B. Kim", badgeNumber: "1345", defaultAssignment: "Beat 8" } }),
  ]);

  const shift = await prisma.shift.create({
    data: {
      name: "A-Shift Days",
      roster: {
        create: officers.map((o) => ({ officerId: o.id })),
      },
    },
  });

  console.log(`Seeded ${officers.length} officers and shift "${shift.name}"`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

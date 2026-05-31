import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const officers = await prisma.officer.findMany({
    orderBy: { name: "asc" },
  });
  return NextResponse.json(officers);
}

export async function POST(req: Request) {
  const body = await req.json();
  const officer = await prisma.officer.create({
    data: {
      name: body.name,
      badgeNumber: body.badgeNumber,
      defaultAssignment: body.defaultAssignment || "",
    },
  });
  return NextResponse.json(officer, { status: 201 });
}

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const shifts = await prisma.shift.findMany({
    include: {
      roster: { include: { officer: true } },
      _count: { select: { briefings: true } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(shifts);
}

export async function POST(req: Request) {
  const body = await req.json();
  const shift = await prisma.shift.create({
    data: {
      name: body.name,
    },
  });
  return NextResponse.json(shift, { status: 201 });
}

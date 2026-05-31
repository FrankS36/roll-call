import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: briefingId } = await params;
  const body = await req.json();
  const { officerId, assignment } = body;

  const briefing = await prisma.briefing.findUnique({
    where: { id: briefingId },
  });
  if (!briefing || briefing.status === "locked") {
    return NextResponse.json({ error: "Cannot update" }, { status: 400 });
  }

  const updated = await prisma.assignment.upsert({
    where: {
      briefingId_officerId: { briefingId, officerId },
    },
    update: { assignment },
    create: { briefingId, officerId, assignment },
    include: { officer: true },
  });

  return NextResponse.json(updated);
}

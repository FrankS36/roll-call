import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: briefingId } = await params;
  const body = await req.json();
  const { officerId } = body;

  const briefing = await prisma.briefing.findUnique({
    where: { id: briefingId },
    include: { bulletin: true },
  });
  if (!briefing || briefing.status === "locked" || !briefing.bulletin) {
    return NextResponse.json({ error: "Cannot update" }, { status: 400 });
  }

  const attestation = await prisma.attestation.upsert({
    where: {
      briefingId_officerId: { briefingId, officerId },
    },
    update: {
      acknowledged: true,
      acknowledgedAt: new Date(),
    },
    create: {
      briefingId,
      officerId,
      bulletinId: briefing.bulletin.id,
      acknowledged: true,
      acknowledgedAt: new Date(),
    },
    include: { officer: true },
  });

  return NextResponse.json(attestation);
}

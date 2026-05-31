import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: briefingId } = await params;
  const body = await req.json();
  const { title, bodyText, category } = body;

  const briefing = await prisma.briefing.findUnique({
    where: { id: briefingId },
    include: { bulletin: true },
  });
  if (!briefing || briefing.status === "locked") {
    return NextResponse.json({ error: "Cannot update" }, { status: 400 });
  }

  let bulletin: { id: string };
  if (briefing.bulletin) {
    bulletin = await prisma.trainingBulletin.update({
      where: { id: briefing.bulletin.id },
      data: { title, body: bodyText, category },
    });
  } else {
    bulletin = await prisma.trainingBulletin.create({
      data: {
        briefingId,
        title,
        body: bodyText,
        category,
      },
    });
    // Create attestation records for all officers
    const attendances = await prisma.attendance.findMany({
      where: { briefingId },
    });
    await prisma.attestation.createMany({
      data: attendances.map((a) => ({
        briefingId,
        officerId: a.officerId,
        bulletinId: bulletin.id,
        acknowledged: false,
      })),
    });
  }

  return NextResponse.json(bulletin);
}

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: briefingId } = await params;
  const body = await req.json();
  const { officerId, status } = body;

  const briefing = await prisma.briefing.findUnique({
    where: { id: briefingId },
  });
  if (!briefing || briefing.status === "locked") {
    return NextResponse.json({ error: "Cannot update" }, { status: 400 });
  }

  const attendance = await prisma.attendance.upsert({
    where: {
      briefingId_officerId: { briefingId, officerId },
    },
    update: {
      status,
      checkedInAt: status === "present" ? new Date() : null,
    },
    create: {
      briefingId,
      officerId,
      status,
      checkedInAt: status === "present" ? new Date() : null,
    },
    include: { officer: true },
  });

  return NextResponse.json(attendance);
}

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const briefing = await prisma.briefing.findUnique({ where: { id } });
  if (!briefing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (briefing.status === "locked") {
    return NextResponse.json({ error: "Already locked" }, { status: 400 });
  }
  if (!briefing.startedAt) {
    return NextResponse.json({ error: "Roll call start time must be set before locking" }, { status: 400 });
  }

  const locked = await prisma.briefing.update({
    where: { id },
    data: {
      status: "locked",
      lockedAt: new Date(),
    },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true }, orderBy: { officer: { name: "asc" } } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });

  return NextResponse.json(locked);
}

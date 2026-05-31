import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const briefing = await prisma.briefing.findUnique({
    where: { id },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true }, orderBy: { officer: { name: "asc" } } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });
  if (!briefing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(briefing);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const briefing = await prisma.briefing.findUnique({ where: { id } });
  if (!briefing || briefing.status === "locked") {
    return NextResponse.json({ error: "Cannot update" }, { status: 400 });
  }

  const updated = await prisma.briefing.update({
    where: { id },
    data: {
      ...(body.status !== undefined && { status: body.status }),
      ...(body.passdownText !== undefined && { passdownText: body.passdownText }),
      ...(body.startedAt !== undefined && { startedAt: body.startedAt ? new Date(body.startedAt) : null }),
    },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true }, orderBy: { officer: { name: "asc" } } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });
  return NextResponse.json(updated);
}

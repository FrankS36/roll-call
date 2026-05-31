import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { generateAccessCode } from "@/lib/access-code";

export async function GET() {
  const briefings = await prisma.briefing.findMany({
    include: {
      shift: true,
      bulletin: true,
      _count: { select: { attendances: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(briefings);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { shiftId, date, passdownText, bulletin, assignments } = body;

  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: { roster: { include: { officer: true } } },
  });
  if (!shift) {
    return NextResponse.json({ error: "Shift not found" }, { status: 404 });
  }

  // Carry forward from the most recent briefing for this shift
  const lastBriefing = await prisma.briefing.findFirst({
    where: { shiftId },
    orderBy: { createdAt: "desc" },
    include: {
      assignments: true,
    },
  });
  const lastAssignments = lastBriefing
    ? new Map(lastBriefing.assignments.map((a) => [a.officerId, a.assignment]))
    : null;
  const carryPassdown = passdownText ?? lastBriefing?.passdownText ?? "";

  const accessCode = generateAccessCode();

  const briefing = await prisma.briefing.create({
    data: {
      shiftId,
      date,
      passdownText: carryPassdown,
      accessCode,
      status: "live",
      attendances: {
        create: shift.roster.map((r) => ({
          officerId: r.officerId,
          status: "absent",
        })),
      },
      assignments: {
        create: shift.roster.map((r) => ({
          officerId: r.officerId,
          assignment:
            assignments?.[r.officerId] ||
            lastAssignments?.get(r.officerId) ||
            r.officer.defaultAssignment ||
            "",
        })),
      },
      ...(bulletin?.title
        ? {
            bulletin: {
              create: {
                title: bulletin.title,
                body: bulletin.body || "",
                category: bulletin.category || "",
              },
            },
          }
        : {}),
    },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });

  // Create attestation records if bulletin exists
  if (briefing.bulletin) {
    await prisma.attestation.createMany({
      data: shift.roster.map((r) => ({
        briefingId: briefing.id,
        officerId: r.officerId,
        bulletinId: briefing.bulletin!.id,
        acknowledged: false,
      })),
    });
  }

  const full = await prisma.briefing.findUnique({
    where: { id: briefing.id },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });

  return NextResponse.json(full, { status: 201 });
}

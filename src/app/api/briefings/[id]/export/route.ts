import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "csv";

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

  if (format === "csv") {
    const assignmentMap = new Map(
      briefing.assignments.map((a) => [a.officerId, a.assignment])
    );
    const attestationMap = new Map(
      briefing.attestations.map((a) => [
        a.officerId,
        { acknowledged: a.acknowledged, acknowledgedAt: a.acknowledgedAt },
      ])
    );

    const header =
      "Officer Name,Badge #,Status,Assignment,Checked In At,Training Acknowledged,Acknowledged At";
    const rows = briefing.attendances.map((att) => {
      const attest = attestationMap.get(att.officerId);
      return [
        `"${att.officer.name}"`,
        att.officer.badgeNumber,
        att.status,
        `"${assignmentMap.get(att.officerId) || ""}"`,
        att.checkedInAt ? new Date(att.checkedInAt).toISOString() : "",
        attest?.acknowledged ? "Yes" : "No",
        attest?.acknowledgedAt
          ? new Date(attest.acknowledgedAt).toISOString()
          : "",
      ].join(",");
    });

    const meta = [
      `# Roll Call Record`,
      `# Shift: ${briefing.shift.name}`,
      `# Date: ${briefing.date}`,
      `# Roll Call Started: ${briefing.startedAt ? new Date(briefing.startedAt).toISOString() : "N/A"}`,
      `# Locked At: ${briefing.lockedAt ? new Date(briefing.lockedAt).toISOString() : "N/A"}`,
      `# Training: ${briefing.bulletin?.title || "None"} (${briefing.bulletin?.category || "N/A"})`,
      `# Pass-down: ${briefing.passdownText || "None"}`,
      "",
    ];

    const csv = [...meta, header, ...rows].join("\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="rollcall-${briefing.date}-${briefing.shift.name.replace(/\s+/g, "-")}.csv"`,
      },
    });
  }

  return NextResponse.json({ error: "Unsupported format" }, { status: 400 });
}

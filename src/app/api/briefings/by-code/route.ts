import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code")?.toUpperCase();

  if (!code) {
    return NextResponse.json({ error: "Code required" }, { status: 400 });
  }

  const briefing = await prisma.briefing.findUnique({
    where: { accessCode: code },
    include: {
      shift: true,
      bulletin: true,
      attendances: { include: { officer: true }, orderBy: { officer: { name: "asc" } } },
      assignments: { include: { officer: true } },
      attestations: { include: { officer: true } },
    },
  });

  if (!briefing) {
    return NextResponse.json({ error: "Invalid code" }, { status: 404 });
  }

  return NextResponse.json(briefing);
}

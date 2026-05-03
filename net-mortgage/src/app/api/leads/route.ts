import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Simple token auth — set ADMIN_SECRET in .env */
function authorized(req: NextRequest) {
  const token =
    req.headers.get("x-admin-secret") ??
    req.nextUrl.searchParams.get("secret");
  return token === process.env.ADMIN_SECRET;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const limit = Math.min(Number(searchParams.get("limit") ?? "500"), 2000);
  const offset = Number(searchParams.get("offset") ?? "0");
  const eventType = searchParams.get("eventType") ?? undefined;
  const since = searchParams.get("since"); // ISO date string

  const [total, events] = await prisma.$transaction([
    prisma.leadEvent.count({
      where: {
        ...(eventType ? { eventType } : {}),
        ...(since ? { createdAt: { gte: new Date(since) } } : {}),
      },
    }),
    prisma.leadEvent.findMany({
      where: {
        ...(eventType ? { eventType } : {}),
        ...(since ? { createdAt: { gte: new Date(since) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
  ]);

  type LeadEvent = Awaited<ReturnType<typeof prisma.leadEvent.findFirst>>;

  // Parse JSON payload for each event so response is fully structured
  const parsed = events.map((e: NonNullable<LeadEvent>) => ({
    ...e,
    payload: (() => {
      try {
        return JSON.parse(e.payload);
      } catch {
        return e.payload;
      }
    })(),
  }));

  return NextResponse.json({ total, events: parsed });
}

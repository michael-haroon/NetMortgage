import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventType, payload } = body as {
      eventType: string;
      payload: Record<string, unknown>;
    };

    if (!eventType) {
      return NextResponse.json({ error: "Missing eventType" }, { status: 400 });
    }

    const anonymousId =
      req.cookies.get("gfs_visitor")?.value ?? "unknown";
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
      req.headers.get("x-real-ip") ??
      null;
    const userAgent = req.headers.get("user-agent") ?? null;
    const referrer = req.headers.get("referer") ?? null;

    await prisma.leadEvent.create({
      data: {
        anonymousId,
        eventType,
        payload: JSON.stringify(payload ?? {}),
        ip,
        userAgent,
        referrer,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/track]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

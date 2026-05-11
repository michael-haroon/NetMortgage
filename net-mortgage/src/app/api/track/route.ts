import { NextRequest, NextResponse } from "next/server";
// import { prisma } from "@/lib/prisma";

/* ── FRAMEWORK: PII / lead-event tracking endpoint ──────────────────────────────
   This route is ready to collect and store calculator events once an LLC is formed
   and legal data-collection coverage is in place. Re-enable by:
     1. Uncommenting the prisma import above
     2. Uncommenting the handler body below
     3. Re-enabling the fetch() call in CalculatorClient.tsx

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

── END FRAMEWORK ── */

// Tracking is disabled until the LLC is formed.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function POST(_req: NextRequest) {
  return NextResponse.json({ ok: true });
}

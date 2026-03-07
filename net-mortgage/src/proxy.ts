import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { v4 as uuidv4 } from "uuid";

const COOKIE_NAME = "gfs_visitor";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Set anonymous visitor cookie if not already present
  if (!request.cookies.has(COOKIE_NAME)) {
    response.cookies.set(COOKIE_NAME, uuidv4(), {
      httpOnly: false, // client-readable so we can read it in GA events
      sameSite: "lax",
      maxAge: ONE_YEAR,
      path: "/",
    });
  }

  return response;
}

export const config = {
  // Run on all pages except Next.js internals and static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

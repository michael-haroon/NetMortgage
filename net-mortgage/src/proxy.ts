import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { v4 as uuidv4 } from "uuid";

const COOKIE_NAME = "gfs_visitor";
const ONE_YEAR = 60 * 60 * 24 * 365;

// All routes are public — auth is optional (used only for saving results)
export default clerkMiddleware((_auth, request: NextRequest) => {
  const response = NextResponse.next();

  if (!request.cookies.has(COOKIE_NAME)) {
    response.cookies.set(COOKIE_NAME, uuidv4(), {
      httpOnly: false,
      sameSite: "lax",
      maxAge: ONE_YEAR,
      path: "/",
    });
  }

  return response;
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    "/__clerk/:path*",
  ],
};

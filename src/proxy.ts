import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, isValidToken } from "@/lib/auth";

export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/login" ||
    isValidToken(request.cookies.get(AUTH_COOKIE)?.value)
  ) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest$|apple-icon.png$|icon-192.png$|icon-512.png$|api/keep-alive).*)"],
};

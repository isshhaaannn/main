import { NextResponse } from "next/server";

/**
 * Host routing for the staff area, which lives at /admin.
 *   - on the admin host (admin.vrikshvalley.com) "/" opens it, and the shop's
 *     pages are not served there.
 *   - on any other host it is reachable at /admin.
 * The pages hold no data of their own: every admin API call is checked against
 * a verified Firebase staff sign-in (lib/serverAuth.js requireAdmin).
 */
export function proxy(request) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const { pathname } = request.nextUrl;

  if (host.startsWith("admin.")) {
    if (pathname === "/") return NextResponse.rewrite(new URL("/admin", request.url));
    const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
    if (isAdminPath || pathname.startsWith("/api/")) return NextResponse.next();
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Skip Next internals and files with an extension (images, fonts, robots.txt...).
  matcher: ["/((?!_next/|.*[.]).*)"],
};

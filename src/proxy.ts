import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { APP_ROUTE_PREFIXES, AUTH_ROUTES, HOME_ROUTE, ONBOARDING_ROUTE, matchesPrefix } from "@/lib/routes";

/**
 * Optimistic routing only: decodes the session cookie, never touches the database.
 * Real authorization happens in the Data Access Layer (src/lib/auth/dal.ts) next to each data read.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const isApi = pathname.startsWith("/api/");

  if (isApi) {
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.next();
  }

  if (matchesPrefix(pathname, AUTH_ROUTES)) {
    if (user) return redirect(req.nextUrl, user.onboarded ? HOME_ROUTE : ONBOARDING_ROUTE);
    return NextResponse.next();
  }

  if (pathname === ONBOARDING_ROUTE) {
    if (!user) return redirect(req.nextUrl, "/login");
    if (user.onboarded) return redirect(req.nextUrl, HOME_ROUTE);
    return NextResponse.next();
  }

  if (matchesPrefix(pathname, APP_ROUTE_PREFIXES)) {
    if (!user) {
      const url = new URL("/login", req.nextUrl);
      url.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(url);
    }
    if (!user.onboarded) return redirect(req.nextUrl, ONBOARDING_ROUTE);
  }

  return NextResponse.next();
});

function redirect(base: URL, path: string) {
  return NextResponse.redirect(new URL(path, base));
}

export const config = {
  // Skip Auth.js endpoints, Next internals, static files and the public PWA files.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|offline\\.html|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)"],
};

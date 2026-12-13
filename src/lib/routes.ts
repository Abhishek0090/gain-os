/** Route groups shared by the proxy and navigation. */
export const AUTH_ROUTES = ["/login", "/register"] as const;
export const ONBOARDING_ROUTE = "/onboarding";
export const HOME_ROUTE = "/dashboard";

export const APP_ROUTE_PREFIXES = [
  "/dashboard",
  "/nutrition",
  "/diary",
  "/weight",
  "/workouts",
  "/budget",
  "/journal",
  "/coach",
  "/settings",
] as const;

export function matchesPrefix(pathname: string, prefixes: readonly string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

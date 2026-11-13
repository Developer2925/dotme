import { NextResponse, type NextRequest } from "next/server";
import { isLocale, pickLocale } from "@/i18n/config";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  if (isLocale(first)) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // skip Next internals, API routes, the admin app and anything with a file extension
  matcher: ["/((?!_next|api|admin(?:/|$)|media(?:/|$)|.*\\..*).*)"],
};

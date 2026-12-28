import { NextRequest, NextResponse } from "next/server";

function getSecretSlug(): string {
  const raw = process.env.ADMIN_SECRET_PATH?.trim() || "rose-ops-console";
  return raw.replace(/^\/+|\/+$/g, "") || "rose-ops-console";
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secretSlug = getSecretSlug();
  const secretPrefix = `/${secretSlug}`;

  // Block public /admin and /admin.html with 404
  if (
    pathname === "/admin" ||
    pathname === "/admin.html" ||
    pathname.startsWith("/admin/")
  ) {
    return NextResponse.rewrite(new URL("/__not_found__", request.url), {
      status: 404,
    });
  }

  // Rewrite secret admin slug -> internal /admin routes
  if (pathname === secretPrefix || pathname.startsWith(`${secretPrefix}/`)) {
    const rest = pathname.slice(secretPrefix.length);
    const targetPath = `/admin${rest}`;
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};

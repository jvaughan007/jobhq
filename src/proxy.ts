import { NextResponse, type NextRequest } from "next/server";
import { isAllowedRequest } from "@/lib/origin";

// Guards state-changing API requests against CSRF and DNS rebinding.
// See src/lib/origin.ts for the policy.
export function proxy(request: NextRequest) {
  const allowed = isAllowedRequest({
    method: request.method,
    origin: request.headers.get("origin"),
    host: request.headers.get("host"),
  });
  if (!allowed) {
    return NextResponse.json({ error: "cross-origin request rejected" }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};

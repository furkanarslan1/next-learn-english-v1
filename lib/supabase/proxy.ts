import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { fetchWithTimeout, isUnreachable } from "./fetch";

const PUBLIC_PATHS = ["/welcome", "/login", "/signup", "/forgot-password", "/auth", "/offline", "/privacy", "/terms"];

// Auth retries failed requests with backoff, which took ~25 s when Supabase was
// unreachable. Every page waits on this check, so cap it.
const AUTH_CHECK_TIMEOUT_MS = 5000;

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: fetchWithTimeout },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Validates the JWT and refreshes the session cookie when needed.
  // Don't run any code between createServerClient and getClaims.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const result = await Promise.race([
    supabase.auth.getClaims(),
    new Promise<"timeout">((resolve) => {
      timer = setTimeout(() => resolve("timeout"), AUTH_CHECK_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer)); // don't leave a timer behind on every request
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Visitors who are not signed in get the landing page at "/" (the URL stays "/").
  const landing = () => {
    const rewritten = NextResponse.rewrite(new URL("/welcome", request.url));
    response.cookies.getAll().forEach((cookie) => rewritten.cookies.set(cookie));
    return rewritten;
  };

  // Supabase is down or unreachable: public pages still load, everything else
  // goes to the login page with an honest message instead of hanging.
  if (result === "timeout" || isUnreachable(result.error)) {
    if (pathname === "/") return landing();
    if (isPublic) return response;
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?error=unreachable";
    return NextResponse.redirect(url);
  }

  const isLoggedIn = !!result.data?.claims;

  if (!isLoggedIn && pathname === "/") return landing();

  if (!isLoggedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Back to this page after signing in.
    url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && (pathname === "/login" || pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

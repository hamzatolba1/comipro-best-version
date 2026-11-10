import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  const isAdminLogin = path === "/admin/login";
  const isRecruitmentDashboard = path.startsWith("/recruitment/dashboard");
  const isProtected = isRecruitmentDashboard || path.startsWith("/dashboard") ||
    (path.startsWith("/admin") && !isAdminLogin);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isProtected) return new NextResponse("Authentication is temporarily unavailable.", { status: 503 });
    return NextResponse.next({ request });
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const url = request.nextUrl.clone();

  if (!isProtected) {
    return supabaseResponse;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const userResult = await Promise.race([
    supabase.auth.getUser().catch(() => null),
    new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 3500); }),
  ]).finally(() => clearTimeout(timer));

  const user = userResult && "data" in userResult ? userResult.data.user : null;

  if (!user && isProtected) {
    url.pathname = url.pathname.startsWith("/admin") ? "/admin/login" : isRecruitmentDashboard ? "/recruitment/login" : "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    const redirect = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return supabaseResponse;
}

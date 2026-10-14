import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Return early or continue if env variables are missing during Netlify build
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
  const isAdminLogin = url.pathname === "/admin/login";
  const isRecruitmentDashboard = url.pathname.startsWith("/recruitment/dashboard");
  const isProtected =
    isRecruitmentDashboard || url.pathname.startsWith("/dashboard") ||
    (url.pathname.startsWith("/admin") && !isAdminLogin);

  if (!isProtected) {
    return supabaseResponse;
  }

  const userResult = await Promise.race([
    supabase.auth.getUser(),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
  ]);

  const user = userResult && "data" in userResult ? userResult.data.user : null;

  if (!user && isProtected) {
    url.pathname = url.pathname.startsWith("/admin") ? "/admin/login" : isRecruitmentDashboard ? "/recruitment/login" : "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

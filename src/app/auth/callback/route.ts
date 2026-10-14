import { createClient } from "@/lib/supabase/server";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const next = requestUrl.searchParams.get("next");
  const redirectPath = isSafeRelativePath(next, "/dashboard");

  if (code || (tokenHash && requestUrl.searchParams.get("type") === "recovery")) {
    const supabase = await createClient();
    const { error } = code ? await supabase.auth.exchangeCodeForSession(code) : await supabase.auth.verifyOtp({token_hash: tokenHash!, type:"recovery"});
    if (error) {
      const target = ["/reset-password","/recruitment/reset-password"].includes(redirectPath) ? `${redirectPath}?error=access_denied` : "/login?message=auth-error";
      return NextResponse.redirect(new URL(target, requestUrl.origin));
    }
  }

  return NextResponse.redirect(new URL(redirectPath, requestUrl.origin));
}

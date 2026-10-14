import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type UserRole = "admin" | "client";

export type SessionProfile = {
  id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  avatar_url: string | null;
  role: UserRole;
  blocked: boolean | null;
};

export async function getCurrentUserWithProfile() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, first_name, last_name, email, avatar_url, role, blocked")
    .eq("id", user.id)
    .maybeSingle<SessionProfile>();

  return {
    supabase,
    user,
    profile: profile ?? {
      id: user.id,
      full_name: user.user_metadata?.full_name ?? null,
      first_name: null,
      last_name: null,
      email: user.email ?? null,
      avatar_url: null,
      role: "client" as const,
      blocked: false,
    },
  };
}

export async function requireUserPage() {
  const session = await getCurrentUserWithProfile();

  if (!session.user) {
    redirect("/login");
  }

  if (session.profile?.blocked) {
    redirect("/login?message=blocked");
  }

  return session;
}

export async function requireAdminPage() {
  const session = await getCurrentUserWithProfile();

  if (!session.user) {
    redirect("/admin/login");
  }

  if (session.profile?.role !== "admin" || session.profile?.blocked) {
    redirect("/dashboard");
  }

  return session;
}

export async function requireAdminApi() {
  const session = await getCurrentUserWithProfile();

  if (!session.user) {
    return { ...session, error: "Authentication required", status: 401 };
  }

  if (session.profile?.role !== "admin" || session.profile?.blocked) {
    return { ...session, error: "Admin access required", status: 403 };
  }

  return { ...session, error: null, status: 200 };
}

export async function logAdminActivity(action: string, entityType: string, entityId?: string, metadata?: Record<string, unknown>) {
  const { supabase, user, profile } = await getCurrentUserWithProfile();

  if (!user || profile?.role !== "admin") {
    return;
  }

  await supabase.from("admin_activity_logs").insert({
    admin_id: user.id,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    metadata: metadata ?? {},
  });
}

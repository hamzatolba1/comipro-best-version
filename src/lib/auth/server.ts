import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import { isPlatformAdmin, isRecruitmentStaff, type UserRole } from "./roles";
import { permissions, hasPermission, type Permission } from "./permissions";
export type { UserRole } from "./roles";

export type SessionProfile = {
  id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  avatar_url: string | null;
  role: UserRole;
  blocked: boolean | null;
  recruitment_can_update: boolean;
};

export async function getCurrentUserWithProfile() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, profile: null, authUnavailable: !!error && (error.status === undefined || error.status === 0 || error.status >= 500) && error.name !== "AuthSessionMissingError" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, first_name, last_name, email, avatar_url, role, blocked, recruitment_can_update")
    .eq("id", user.id)
    .maybeSingle<SessionProfile>();

  return {
    supabase,
    user,
    profile: profile ?? null,
    authUnavailable: false,
  };
}

export async function requireUserPage() {
  const session = await getCurrentUserWithProfile();
  if (session.authUnavailable) throw new Error("Authentication is temporarily unavailable. Please retry.");

  if (!session.user) {
    redirect("/login");
  }

  if (session.profile?.blocked) {
    redirect("/login?message=blocked");
  }
  if (!session.profile) throw new Error("Account permissions could not be loaded. Please retry.");

  return session;
}

export async function requireAdminPage() {
  const session = await getCurrentUserWithProfile();
  if (session.authUnavailable) throw new Error("Authentication is temporarily unavailable. Please retry.");

  if (!session.user) {
    redirect("/admin/login");
  }
  if (!session.profile) throw new Error("Account permissions could not be loaded. Please retry.");

  if (session.profile?.role === "recruitment_manager" && !session.profile.blocked) {
    redirect("/admin/recruitment");
  }
  if (!isPlatformAdmin(session.profile?.role) || session.profile?.blocked) {
    redirect("/dashboard");
  }

  const grants = await getSessionPermissions(session);
  if (!grants.includes("platform.manage")) redirect(grants.includes("members.read") ? "/admin/recruitment?tab=members" : grants.includes("recruitment.read") ? "/admin/recruitment" : "/dashboard");

  return session;
}

export async function requireAdminApi() {
  const session = await getCurrentUserWithProfile();
  if (session.authUnavailable) return { ...session, error: "Authentication unavailable", status: 503 };

  if (!session.user) {
    return { ...session, error: "Authentication required", status: 401 };
  }

  if (!session.profile) return { ...session, error: "Account permissions unavailable", status: 503 };
  if (!isPlatformAdmin(session.profile?.role) || session.profile?.blocked) {
    return { ...session, error: "Admin access required", status: 403 };
  }

  let grants: Permission[];
  try { grants = await getSessionPermissions(session); }
  catch { return { ...session, error: "Account permissions unavailable", status: 503 }; }
  if (!grants.includes("platform.manage")) return { ...session, error: "Platform access required", status: 403 };

  return { ...session, error: null, status: 200 };
}

export async function requireRecruitmentPage() {
  const session = await requireUserPage();
  if (!isRecruitmentStaff(session.profile?.role)) redirect("/dashboard");
  const grants = await getSessionPermissions(session);
  if (!grants.includes("recruitment.read") && !grants.includes("members.read")) redirect("/dashboard");
  return { ...session, permissions: grants };
}

export async function getSessionPermissions(session: Awaited<ReturnType<typeof getCurrentUserWithProfile>>): Promise<Permission[]> {
  if (!session.profile || session.profile.blocked) return [];
  if (session.profile.role !== "admin") return permissions.filter((permission) => hasPermission(session.profile!.role, [], permission, session.profile!.recruitment_can_update));
  const { data, error } = await session.supabase.rpc("my_permissions");
  if (error) throw new Error("Account permissions could not be loaded. Please retry.");
  return permissions.filter((permission) => data?.includes(permission));
}

export async function logAdminActivity(action: string, entityType: string, entityId?: string, metadata?: Record<string, unknown>) {
  const { supabase, user, profile } = await getCurrentUserWithProfile();

  if (!user || !isPlatformAdmin(profile?.role) || profile?.blocked) {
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

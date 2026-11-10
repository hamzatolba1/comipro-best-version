"use client";

import { createClient } from "@/lib/supabase/client";
import React, { createContext, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { userRoles, type UserRole } from "@/lib/auth/roles";
import { permissions as permissionNames, hasPermission, type Permission } from "@/lib/auth/permissions";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  role: UserRole | null;
  canRecruitment: boolean;
  canRecruitmentUpdate: boolean;
  canMembership: boolean;
  canMembershipUpdate: boolean;
  permissions: Permission[];
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isAdmin: false,
  role: null,
  canRecruitment: false,
  canRecruitmentUpdate: false,
  canMembership: false,
  canMembershipUpdate: false,
  permissions: [],
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const identity = React.useRef<string | null>(null);
  const supabase = React.useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState<{ id: string; role: UserRole | null; permissions: Permission[] } | null>(
    null,
  );
  const lastAccess = React.useRef("");
  const [accessVersion, refreshAccessVersion] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    let revision = 0;
    const refreshAccess = async () => {
      const request = ++revision;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role, blocked, recruitment_can_update")
          .eq("id", userId)
          .maybeSingle();
        if (active && request === revision) {
          const role = !error && data?.blocked === false && userRoles.includes(data?.role) ? data.role as UserRole : null;
          let grants: Permission[];
          if (role === "admin") {
            const result = await supabase.rpc("my_permissions");
            grants = result.error ? [] : permissionNames.filter((permission) => result.data?.includes(permission));
          } else grants = permissionNames.filter((permission) => hasPermission(role, [], permission, data?.recruitment_can_update === true));
          if (!active || request !== revision) return;
          const fingerprint = `${userId}:${role}:${grants.join(",")}`;
          if (lastAccess.current && lastAccess.current !== fingerprint) router.refresh();
          lastAccess.current = fingerprint;
          setAccess({ id: userId, role, permissions: grants });
        }
      } catch {
        if (active && request === revision)
          setAccess({ id: userId, role: null, permissions: [] });
      }
    };
    void refreshAccess();
    window.addEventListener("focus", refreshAccess);
    window.addEventListener("online", refreshAccess);
    const timer = setInterval(refreshAccess, 30_000);
    const channel = supabase.channel(`self-access:${userId}`).on("postgres_changes", {
      event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}`,
    }, refreshAccess).subscribe();
    return () => {
      active = false;
      window.removeEventListener("focus", refreshAccess);
      window.removeEventListener("online", refreshAccess);
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [userId, supabase, router, accessVersion]);

  useEffect(() => {
    let active = true;
    let receivedAuthEvent = false;
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active || receivedAuthEvent) return;
        setSession(session);
        setUser(session?.user ?? null);
        identity.current = session?.user.id ?? null;
        setLoading(false);
      })
      .catch(() => {
        if (!active || receivedAuthEvent) return;
        setSession(null);
        setUser(null);
        setLoading(false);
      });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      receivedAuthEvent = true;
      const changed = identity.current !== (session?.user.id ?? null);
      identity.current = session?.user.id ?? null;
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (changed || event === "SIGNED_OUT") {
        setAccess(null);
        lastAccess.current = "";
      }
      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") refreshAccessVersion((v) => v + 1);
      if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && changed))
        queueMicrotask(() => {
          if (active) router.refresh();
        });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin: !!userId && access?.id === userId && access.permissions.includes("platform.manage"),
        role: !!userId && access?.id === userId ? access.role : null,
        canRecruitment: !!userId && access?.id === userId && (access.permissions.includes("recruitment.read") || access.permissions.includes("members.read")),
        canRecruitmentUpdate: !!userId && access?.id === userId && access.permissions.includes("recruitment.update"),
        canMembership: !!userId && access?.id === userId && access.permissions.includes("members.read"),
        canMembershipUpdate: !!userId && access?.id === userId && access.permissions.includes("members.update"),
        permissions: !!userId && access?.id === userId ? access.permissions : [],
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

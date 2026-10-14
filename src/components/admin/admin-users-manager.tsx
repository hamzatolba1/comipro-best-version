"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";
import React from "react";
import { toast } from "sonner";

type AdminUser = {
  id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  country: string | null;
  city: string | null;
  role: "admin" | "client";
  blocked: boolean;
  created_at: string;
};

export function AdminUsersManager({ initialUsers }: { initialUsers: AdminUser[] }) {
  const [users, setUsers] = React.useState(initialUsers);

  const patchUser = async (user: AdminUser, update: Partial<AdminUser>) => {
    const response = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, ...update }),
    });
    const body = await response.json();

    if (!response.ok) {
      toast.error(body.error ?? "Could not update user.");
      return;
    }

    setUsers((current) => current.map((item) => (item.id === user.id ? body.user : item)));
    toast.success("User updated.");
  };

  if (users.length === 0) {
    return (
      <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-10 text-center text-white">
        <Users className="mx-auto h-10 w-10 text-white/30" />
        <h2 className="mt-4 text-xl font-black">No users found</h2>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {users.map((user) => {
        const name = user.full_name || [user.first_name, user.last_name].filter(Boolean).join(" ") || "Unnamed client";
        return (
          <article key={user.id} className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5 text-white">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">{user.role}</Badge>
                  {user.blocked ? <Badge className="border-red-400/20 bg-red-400/10 text-red-200">Blocked</Badge> : null}
                </div>
                <h2 className="mt-3 text-lg font-black">{name}</h2>
                <p className="text-sm text-white/55">{user.email ?? "No email"}</p>
                <p className="mt-2 text-xs text-white/40">
                  {[user.company_name, user.country, user.city].filter(Boolean).join(" / ") || "No company/location"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={user.role}
                  onChange={(event) => patchUser(user, { role: event.target.value as "admin" | "client" })}
                  className="h-11 rounded-full border border-white/10 bg-black/30 px-4 text-sm font-black outline-none"
                >
                  <option className="bg-[#111214]" value="client">Client</option>
                  <option className="bg-[#111214]" value="admin">Admin</option>
                </select>
                <Button type="button" variant={user.blocked ? "secondary" : "danger"} onClick={() => patchUser(user, { blocked: !user.blocked })}>
                  {user.blocked ? "Unblock" : "Block"}
                </Button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

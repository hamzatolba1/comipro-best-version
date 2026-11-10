import type { UserRole } from "./roles.ts";

export const permissions = [
  "platform.manage", "overview.read", "orders.manage", "customers.read",
  "messages.manage", "services.manage", "accounts.manage", "recruitment.read",
  "recruitment.update", "members.read", "members.update", "opportunities.manage",
  "portal.settings.manage", "email.manage", "notifications.manage", "uploads.manage",
  "analytics.read", "audit.read", "system.read",
] as const;
export type Permission = (typeof permissions)[number];
const ownerOnly = new Set<Permission>(["portal.settings.manage", "system.read"]);
export function hasPermission(role: UserRole | null | undefined, grants: readonly string[], permission: Permission, recruitmentWrite = false) {
  if (role === "super_admin") return true;
  if (role === "recruitment_manager") return permission === "recruitment.read" || (permission === "recruitment.update" && recruitmentWrite);
  return role === "admin" && (grants.includes(permission) || (!ownerOnly.has(permission) && grants.includes("platform.manage")));
}
export function permissionForAdminPath(path: string): Permission {
  if (path.startsWith("/admin/recruitment")) return "recruitment.read";
  if (path.startsWith("/admin/portal")) return "portal.settings.manage";
  if (path.startsWith("/admin/opportunities")) return "opportunities.manage";
  if (path.startsWith("/admin/health")) return "system.read";
  if (path.startsWith("/admin/audit")) return "audit.read";
  const key = path.split("/")[2];
  return ({ orders: "orders.manage", customers: "customers.read", messages: "messages.manage", services: "services.manage", users: "accounts.manage", support: "messages.manage", notifications: "notifications.manage", "email-logs": "email.manage", uploads: "uploads.manage", analytics: "analytics.read" } as Record<string, Permission>)[key] ?? "overview.read";
}

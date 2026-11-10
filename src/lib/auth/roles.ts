export const userRoles = ["client", "recruitment_manager", "admin", "super_admin"] as const;
export type UserRole = (typeof userRoles)[number];
export function isPlatformAdmin(role: unknown): boolean {
  return role === "admin" || role === "super_admin";
}
export function isRecruitmentStaff(role: unknown): boolean {
  return isPlatformAdmin(role) || role === "recruitment_manager";
}
export function canUpdateRecruitment(role: unknown, granted: boolean): boolean {
  return isPlatformAdmin(role) || (role === "recruitment_manager" && granted);
}
export const roleLabels = {
  en: { client: "Client", recruitment_manager: "Recruitment Manager", admin: "Admin", super_admin: "Super Admin" },
  fr: { client: "Client", recruitment_manager: "Responsable recrutement", admin: "Admin", super_admin: "Super Admin" },
  ar: { client: "عميل", recruitment_manager: "مسؤول التوظيف", admin: "مدير", super_admin: "المدير الرئيسي" },
};

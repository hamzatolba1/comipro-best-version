import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasPermission, permissions } from "../src/lib/auth/permissions.ts";

const read = (path: string) => readFileSync(path, "utf8");

test("Super Admin retains global access to every recruitment workflow", () => {
  for (const permission of permissions) {
    assert.equal(hasPermission("super_admin", [], permission), true, permission);
  }

  const users = read("src/components/admin/admin-users-manager.tsx");
  const memberApi = read("src/app/api/recruitment/manage/route.ts");
  const recruitmentPage = read("src/app/admin/(recruitment)/recruitment/page.tsx");
  assert.match(users, /tab=members&member=/);
  assert.match(memberApi, /\.eq\("user_id", filters\.member\)/);
  assert.match(recruitmentPage, /initialMemberId/);
});

test("account deletion is Super-Admin-only and protects owner and referral data", () => {
  const api = read("src/app/api/admin/users/route.ts");
  const users = read("src/components/admin/admin-users-manager.tsx");
  const customers = read("src/components/admin/customer-workspace.tsx");

  assert.match(api, /assertSameOrigin\(request\)/);
  assert.match(api, /session\.profile\?\.role !== "super_admin"/);
  assert.match(api, /body\.id === session\.user\?\.id/);
  assert.match(api, /last active Super Admin cannot be deleted/);
  assert.match(api, /linkedLeads/);
  assert.match(api, /auth\.admin\.deleteUser\(body\.id\)/);
  assert.match(users, /ConfirmedDeleteButton/);
  assert.match(customers, /ConfirmedDeleteButton/);
});

test("job candidate deletion is separately scoped and Super-Admin-only", () => {
  const api = read("src/app/api/recruitment/applications/route.ts");
  const page = read("src/components/recruitment/candidate-workspace.tsx");

  assert.match(api, /Only the Super Admin can permanently delete job applications/);
  assert.match(api, /confirmation: z\.literal\("DELETE"\)/);
  assert.match(api, /from\("recruitment_applications"\)[\s\S]*?\.delete\(\)/);
  assert.match(page, /role === "super_admin" && <ConfirmedDeleteButton/);
});

test("members can delete only their own referral contacts while authorized admins can manage all", () => {
  const api = read("src/app/api/recruitment/manage/route.ts");
  const dashboard = read("src/components/recruitment/dashboard.tsx");

  assert.match(api, /export async function DELETE\(request: Request\)/);
  assert.match(api, /requireCapability\("members\.update"\)/);
  assert.match(api, /recruitmentSession\(false\)/);
  assert.match(api, /lead\.member_id !== ownerId/);
  assert.match(api, /deletion = deletion\.eq\("member_id", ownerId\)/);
  assert.match(api, /payload\.confirmation !== lead\.full_name/);
  assert.match(api, /action: "lead\.deleted"/);
  assert.match(dashboard, /ConfirmedDeleteButton/);
  assert.match(dashboard, /recruitmentRequest\("manage", "DELETE"/);
  assert.match(api, /if \(!admin\) query = query\.eq\("member_id", session\.user!\.id\)/);
});

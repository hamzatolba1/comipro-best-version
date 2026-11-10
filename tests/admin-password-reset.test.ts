import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { adminPasswordResetSchema, generateTemporaryPassword } from "../src/lib/security/admin-password-reset.ts";
import { localeCatalog, translationLeaves } from "../src/i18n/catalog.ts";

const resetRoute = readFileSync("src/app/api/admin/users/password/route.ts", "utf8");
const auditRoute = readFileSync("src/app/api/admin/password-audit/route.ts", "utf8");
const manager = readFileSync("src/components/admin/password-reset-manager.tsx", "utf8");

test("temporary passwords are cryptographically generated, strong, and bounded", () => {
  for (const size of [12, 24, 48]) {
    const password = generateTemporaryPassword(size);
    assert.equal(password.length, size);
    assert.match(password, /[A-Z]/);
    assert.match(password, /[a-z]/);
    assert.match(password, /\d/);
    assert.match(password, /[^A-Za-z0-9]/);
  }
  assert.throws(() => generateTemporaryPassword(11), RangeError);
  assert.throws(() => generateTemporaryPassword(129), RangeError);
});

test("admin reset input requires a strong password and matching confirmation", () => {
  const base = { id: "d005c4e6-fef7-42d7-92a5-02f56e4572d5", method: "manual" as const };
  assert.equal(adminPasswordResetSchema.safeParse({ ...base, password: "StrongPass123!", confirmation: "StrongPass123!" }).success, true);
  for (const password of ["short", "alllowercase123!", "ALLUPPERCASE123!", "NoNumbersHere!!", "NoSymbols12345"]) {
    assert.equal(adminPasswordResetSchema.safeParse({ ...base, password, confirmation: password }).success, false, password);
  }
  assert.equal(adminPasswordResetSchema.safeParse({ ...base, password: "StrongPass123!", confirmation: "DifferentPass123!" }).success, false);
  assert.equal(adminPasswordResetSchema.safeParse({ ...base, password: "StrongPass123!", confirmation: "StrongPass123!", role: "super_admin" }).success, false);
});

test("reset endpoint is origin-checked, rate-limited, Super-Admin-only, and server-side", () => {
  assert.match(resetRoute, /assertSameOrigin\(request\)/);
  assert.match(resetRoute, /requireAdminApi\(\)/);
  assert.match(resetRoute, /profile\?\.role !== "super_admin"/);
  assert.match(resetRoute, /rateLimit\(/);
  assert.match(resetRoute, /createPrivilegedClient\(\)/);
  assert.match(resetRoute, /auth\.admin\.updateUserById/);
  assert.match(resetRoute, /input\.id === session\.user/);
  const auditMetadata = resetRoute.match(/metadata:\s*\{([\s\S]*?)\n\s*\},\n\s*\}\);/);
  assert.ok(auditMetadata);
  assert.doesNotMatch(auditMetadata[1], /password|confirmation/i);
});

test("reset UI is shared across account workspaces and localized in every supported language", () => {
  assert.match(readFileSync("src/components/admin/admin-users-manager.tsx", "utf8"), /AdminPasswordResetButton/);
  assert.match(readFileSync("src/components/admin/customer-workspace.tsx", "utf8"), /AdminPasswordResetButton/);
  assert.match(readFileSync("src/components/recruitment/admin.tsx", "utf8"), /AdminPasswordResetButton/);
  assert.match(manager, /type=\{showPassword \? "text" : "password"\}/);
  assert.match(manager, /generateTemporaryPassword\(\)/);
  assert.match(manager, /navigator\.clipboard\.writeText/);
  assert.match(auditRoute, /role !== "super_admin"/);
  const reference = translationLeaves(localeCatalog.fr).sort();
  for (const locale of ["en", "ar"] as const) assert.deepEqual(translationLeaves(localeCatalog[locale]).sort(), reference);
});

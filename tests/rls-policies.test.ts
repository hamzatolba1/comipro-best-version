import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const schema = readFileSync("supabase_schema.sql", "utf8");
const hardeningMigration = readFileSync("database/migrations/20260722_platform_hardening.sql", "utf8");
const comiproSql = `${schema}\n${hardeningMigration}`;

test("Comipro schema defines role-aware platform helpers", () => {
  assert.match(comiproSql, /create\s+or\s+replace\s+function\s+public\.is_admin/i);
  assert.match(comiproSql, /profiles_role_check/i);
  assert.match(comiproSql, /prevent_client_role_changes/i);
});

test("Comipro RLS protects admin-owned operational tables", () => {
  assert.match(comiproSql, /admins can manage service catalog/i);
  assert.match(comiproSql, /admins can read orders/i);
  assert.match(comiproSql, /admins can manage uploads/i);
  assert.match(comiproSql, /admins can manage email logs/i);
  assert.match(comiproSql, /admins can read activity logs/i);
});

test("Comipro public access is limited to intended marketplace and tracking paths", () => {
  assert.match(comiproSql, /public can read enabled service catalog/i);
  assert.match(comiproSql, /track_order_public/i);
  assert.match(schema, /profiles are visible to authenticated users"\s+on public\.profiles\s+for select\s+to authenticated\s+using\s*\(\s*true\s*\)/i);
  assert.match(hardeningMigration, /drop policy if exists "profiles are visible to authenticated users" on public\.profiles/i);
  assert.match(hardeningMigration, /create policy "user can read their own profile"\s+on public\.profiles for select\s+to authenticated\s+using \(auth\.uid\(\) = id\)/i);
});

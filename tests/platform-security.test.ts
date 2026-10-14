import assert from "node:assert/strict";
import test from "node:test";
import { createOrderReference, isOrderStatus, canTransitionOrder } from "../src/lib/orders/status.ts";
import { assertSameOrigin } from "../src/lib/security/request-guards.ts";
import { cleanText, isSafeRelativePath } from "../src/lib/validation/shared.ts";

test("order status workflow accepts Comipro marketplace statuses", () => {
  assert.equal(isOrderStatus("submitted"), true);
  assert.equal(isOrderStatus("in_progress"), true);
  assert.equal(isOrderStatus("unknown_status"), false);
  assert.equal(canTransitionOrder("submitted", "under_review"), true);
  assert.equal(canTransitionOrder("completed", "in_progress"), false);
});

test("order references use the Comipro public prefix", () => {
  assert.match(createOrderReference(), /^CMP-\d{8}-[A-Z0-9]{6}$/);
});

test("shared guards sanitize input and reject unsafe redirects", () => {
  assert.equal(cleanText("<b>Hello</b>   Comipro"), "Hello Comipro");
  assert.equal(isSafeRelativePath("/dashboard/orders"), "/dashboard/orders");
  assert.equal(isSafeRelativePath("https://evil.example", "/dashboard"), "/dashboard");
  assert.equal(isSafeRelativePath("//evil.example", "/dashboard"), "/dashboard");
  assert.equal(isSafeRelativePath("/\\evil.example", "/dashboard"), "/dashboard");
  assert.equal(isSafeRelativePath("/\n/evil.example", "/dashboard"), "/dashboard");
});

test("origin guard rejects cross-site mutations", async () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://comipro-best-version.vercel.app";
  const request = new Request("https://comipro-best-version.vercel.app/api/orders", {
    method: "POST",
    headers: { origin: "https://evil.example", host: "comipro-best-version.vercel.app" },
  });

  const response = assertSameOrigin(request);
  assert.equal(response?.status, 403);
});

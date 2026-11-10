import test from "node:test";
import assert from "node:assert/strict";
import {
  directoryFilters,
  conversationFilters,
  sendMessageSchema,
  safeSearch,
} from "../src/lib/validation/operations.ts";
import {
  publicAuthConfigured,
  authFailure,
} from "../src/lib/auth/public-config.ts";
import { mergeMessages } from "../src/lib/messages.ts";
test("operations pagination and message validation reject malformed or oversized input", () => {
  assert.equal(directoryFilters.parse({}).page, 1);
  for (const page of ["-1", "0", "1.5", "NaN", "100001"])
    assert.equal(directoryFilters.safeParse({ page }).success, false);
  assert.equal(
    conversationFilters.safeParse({ before: "not-a-date" }).success,
    false,
  );
  assert.equal(
    conversationFilters.safeParse({ before: "2026-10-18T10:00:00Z" }).success,
    false,
  );
  assert.equal(
    sendMessageSchema.safeParse({
      order: "invalid",
      body: "Hello",
      requestKey: crypto.randomUUID(),
    }).success,
    false,
  );
  assert.equal(
    sendMessageSchema.safeParse({
      order: crypto.randomUUID(),
      body: " ",
      requestKey: crypto.randomUUID(),
    }).success,
    false,
  );
  assert.equal(
    sendMessageSchema.safeParse({
      order: crypto.randomUUID(),
      body: "x".repeat(5001),
      requestKey: crypto.randomUUID(),
    }).success,
    false,
  );
  assert.equal(safeSearch("test),role.eq.admin%"), "testrole.eq.admin");
});
test("auth differentiates missing configuration, provider errors and network failures", () => {
  assert.equal(publicAuthConfigured(undefined, "key"), false);
  assert.equal(
    publicAuthConfigured("https://placeholder.supabase.co", "key"),
    false,
  );
  assert.equal(publicAuthConfigured("javascript:alert(1)", "key"), false);
  assert.equal(
    publicAuthConfigured("https://project.supabase.co", "public-key"),
    true,
  );
  assert.equal(
    publicAuthConfigured("https://project.supabase.co", "sb_secret_test"),
    false,
  );
  const jwt = `header.${btoa(JSON.stringify({ role: "service_role" }))}.signature`;
  assert.equal(publicAuthConfigured("https://project.supabase.co", jwt), false);
  assert.equal(authFailure(new TypeError("fetch")), "network");
  assert.equal(authFailure({ code: "invalid_credentials" }), "credentials");
  assert.equal(authFailure({ status: 429 }), "limited");
  assert.equal(authFailure({}, false), "configuration");
});
test("message catch-up merges stable IDs, read receipts and chronological order", () => {
  const first = {
    id: "a",
    body: "First",
    sender_id: "client",
    created_at: "2026-10-18T10:00:00Z",
    read: false,
  };
  const next = {
    ...first,
    id: "b",
    body: "Reply",
    created_at: "2026-10-18T10:01:00Z",
  };
  const result = mergeMessages([first], [next, { ...first, read: true }, next]);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, "a");
  assert.equal(result[0].read, true);
  assert.equal(result[1].id, "b");
});

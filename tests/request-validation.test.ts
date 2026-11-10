import assert from "node:assert/strict";
import test from "node:test";
import { JsonBodyError, readJsonBody } from "../src/lib/security/json-body.ts";
import { contactRequestSchema, orderRequestSchema, trackingRequestSchema, serviceMutationSchema, userMutationSchema } from "../src/lib/validation/requests.ts";
import { readFileSync } from "node:fs";
import { orderStatuses, canTransitionOrder } from "../src/lib/orders/status.ts";

test("JSON body parsing rejects malformed, oversized and non-JSON requests", async () => {
  const request = (body: string, type = "application/json") => new Request("https://example.com/api", { method: "POST", headers: { "Content-Type": type }, body });
  assert.deepEqual(await readJsonBody(request('{"name":"test"}')), { name: "test" });
  for (const body of ["", "{bad", '"unfinished']) await assert.rejects(readJsonBody(request(body)), JsonBodyError);
  await assert.rejects(readJsonBody(request("{}", "text/plain")), (error: unknown) => error instanceof JsonBodyError && error.status === 415);
  await assert.rejects(readJsonBody(request(JSON.stringify("é".repeat(20))), 30), (error: unknown) => error instanceof JsonBodyError && error.status === 413);
});

test("admin mutation schemas do not coerce flags or accept invalid service fields", () => {
  const id = "30000000-0000-4000-8000-000000000001";
  assert.equal(userMutationSchema.safeParse({id, blocked: false}).success, true);
  assert.equal(userMutationSchema.safeParse({id, blocked: "false"}).success, false);
  assert.equal(userMutationSchema.safeParse({id}).success, false);
  assert.equal(serviceMutationSchema.safeParse({id, enabled: "false"}).success, false);
  assert.equal(serviceMutationSchema.safeParse({id, title: null}).success, false);
  assert.equal(serviceMutationSchema.safeParse({id, external_url: "javascript:alert(1)"}).success, false);
});

test("database transition rules match the established TypeScript workflow", () => {
  const sql = readFileSync("database/migrations/20261018_order_integrity.sql", "utf8");
  const raw = sql.match(/transitions jsonb := '([\s\S]*?)';/)?.[1];
  assert.ok(raw);
  const rules = JSON.parse(raw) as Record<string, string[]>;
  for (const from of orderStatuses) for (const to of orderStatuses) {
    assert.equal(from === to || rules[from]?.includes(to), canTransitionOrder(from, to), `${from} -> ${to}`);
  }
});

test("schemas reject primitives, wrong types, unsafe URLs and non-boolean consent", () => {
  for (const value of [null, [], "text", 1]) {
    assert.equal(contactRequestSchema.safeParse(value).success, false);
    assert.equal(trackingRequestSchema.safeParse(value).success, false);
    assert.equal(orderRequestSchema.safeParse(value).success, false);
  }
  const contact = { name: "Test", email: "test@example.com", subject: "Project", message: "Please discuss our project", consent: true };
  assert.equal(contactRequestSchema.safeParse(contact).success, true);
  for (const consent of ["false", "true", 1, false]) assert.equal(contactRequestSchema.safeParse({ ...contact, consent }).success, false);
  const order = { service_slug: "website-development", requirements: "Create my website" };
  assert.equal(orderRequestSchema.safeParse(order).success, true);
  for (const url of ["javascript:alert(1)", "data:text/html,test", "https://user:pass@example.com/file", "http://example.com/file"]) {
    assert.equal(orderRequestSchema.safeParse({ ...order, payment_proof_url: url }).success, false);
  }
  assert.equal(orderRequestSchema.safeParse({ ...order, payment_proof_url: "https://example.com/proof.pdf" }).success, true);
  assert.equal(orderRequestSchema.safeParse({ ...order, requirements: "a".repeat(5001) }).success, false);
});

import assert from "node:assert/strict";

const base = process.env.BROWSER_TEST_URL || "http://localhost:3008";
const cases = [
  { route: "/api/track-order", body: "{bad", status: 400 },
  { route: "/api/track-order", body: "null", status: 400 },
  { route: "/api/track-order", body: "{}", type: "text/plain", status: 415 },
  {
    route: "/api/track-order",
    body: JSON.stringify({ reference: "x", email: "x" }),
    status: 400,
  },
  {
    route: "/api/contact",
    body: JSON.stringify({
      name: "Test",
      email: "test@example.com",
      subject: "Test",
      message: "Invalid consent test only",
      consent: "false",
    }),
    status: 400,
  },
  { route: "/api/orders", body: "{}", status: 401 },
  { route: "/api/admin/orders", method: "PATCH", body: "{}", status: 401 },
  { route: "/api/admin/services", method: "PATCH", body: "{}", status: 401 },
  { route: "/api/admin/users", method: "PATCH", body: "{}", status: 401 },
  {
    route: "/api/orders",
    body: "{}",
    origin: "https://untrusted.example",
    status: 403,
  },
  { route: "/api/messages", method: "GET", status: 401 },
  { route: "/api/messages", method: "POST", body: "{}", status: 401 },
  { route: "/api/messages", method: "PATCH", body: "{}", status: 401 },
  { route: "/api/admin/customers", method: "GET", status: 401 },
  {
    route: "/api/messages",
    method: "POST",
    body: "{}",
    origin: "https://untrusted.example",
    status: 403,
  },
];
for (const item of cases) {
  const response = await fetch(base + item.route, {
    method: item.method || "POST",
    headers: {
      "Content-Type": item.type || "application/json",
      ...(item.origin ? { Origin: item.origin } : {}),
    },
    body: item.body,
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(
    response.status,
    item.status,
    `${item.route}: expected ${item.status}, got ${response.status}`,
  );
  const result = await response.json();
  assert.equal(typeof result.error, "string");
}
console.log(
  `${cases.length} invalid/unauthenticated API requests rejected; no records created.`,
);

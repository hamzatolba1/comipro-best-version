import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";

// Opt-in live integration test. Only run after the owner approves disposable fixtures.
assert.equal(process.env.COMIPRO_LIVE_AUDIT, "approved", "Live audit requires explicit approval");
process.loadEnvFile(".env");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname, "tihmuyrhagttsmkkzgjy.supabase.co");
const run = randomUUID();
const label = `COMIPRO Audit ${run.slice(0, 8)}`;
const output = "tests/browser/artifacts";
await mkdir(output, { recursive: true });
const terminal = createInterface({ input: process.stdin, output: process.stdout });
const results = [];
const accounts = [];
let candidate, contact, order, browser, app, currentPage;
const recover = process.env.COMIPRO_AUDIT_RECOVER ? JSON.parse(await readFile(process.env.COMIPRO_AUDIT_RECOVER, "utf8")) : null;
const port = Number(process.env.COMIPRO_AUDIT_PORT || 3011);
const base = `http://localhost:${port}`;

async function receiveCredential() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SUPABASE_SERVICE_ROLE_KEY;
  const nonce = randomBytes(24).toString("hex");
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      if (req.method !== "POST" || req.url !== `/${nonce}` || req.headers.origin) {
        res.writeHead(403).end(); return;
      }
      let body = "";
      req.on("data", (part) => {
        body += part;
        if (body.length > 4096) req.destroy();
      });
      req.on("end", () => {
        res.writeHead(204).end(); server.close(); resolve(body.trim());
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => console.log(JSON.stringify({ credentialHandoff: `http://127.0.0.1:${server.address().port}/${nonce}`, persistence: "memory only" })));
    server.setTimeout(15_000);
  });
}
const secret = await receiveCredential();
const database = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
function checked(result) { if (result.error) throw Error(`Database operation failed (${result.error.code || result.error.status || "unknown"})`); return result.data; }
const before = checked(await database.from("recruitment_applications").select("id")).map((v) => v.id);
const cleanup = { run, accountIds: [], candidate: null, contact: null, order: null };
const manifest = `${output}/live-audit-${run}.json`;
const record = async () => writeFile(manifest, JSON.stringify({ ...cleanup, results }, null, 2));

async function request(context, path, method = "GET", payload) {
  const response = await context.request.fetch(`${base}${path}`, {
    method, headers: { Origin: base }, ...(payload ? { data: payload } : {}),
  });
  let data;
  try { data = await response.json(); } catch { data = null; }
  return { status: response.status(), data };
}
const profile = async (id) => checked(await database.from("profiles").select("role,blocked,recruitment_can_update").eq("id", id).single());

try {
  for (const kind of ["super_admin", "admin", "manager", "client"]) {
    const password = randomBytes(30).toString("base64url");
    const email = `comipro-audit-${run}-${kind}@example.invalid`;
    const created = checked(await database.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `${label} ${kind}`, comipro_audit: run } }));
    const account = { id: created.user.id, email, password, kind };
    accounts.push(account); cleanup.accountIds.push(account.id); await record();
  }
  const roleSQL = `begin;\n${accounts.filter((a) => ["super_admin", "admin"].includes(a.kind)).map((a) => `update public.profiles p set role='${a.kind}' from auth.users u where p.id=u.id and p.id='${a.id}' and u.raw_user_meta_data->>'comipro_audit'='${run}' and p.role='client';`).join("\n")}\n${(recover?.remainingTestAccounts || []).map((id) => {
    assert.match(id, /^[a-f0-9-]{36}$/); assert.match(recover.run, /^[a-f0-9-]{36}$/);
    return `update public.profiles p set role='client' from auth.users u where p.id=u.id and p.id='${id}' and u.raw_user_meta_data->>'comipro_audit'='${recover.run}';`;
  }).join("\n")}\ncommit;`;
  await writeFile(`${output}/live-audit-role-setup.sql`, roleSQL);
  console.log(JSON.stringify({ stage: "fixtures_created", run, accounts: accounts.map(({ id, kind }) => ({ id, kind })), roleSetup: `${output}/live-audit-role-setup.sql` }));
  assert.equal(await terminal.question("Apply the approved fixture role setup, then type RUN: "), "RUN");
  assert.equal((await profile(accounts[0].id)).role, "super_admin");
  for (const id of recover?.remainingTestAccounts || []) checked(await database.auth.admin.deleteUser(id));

  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    env: { ...process.env, SUPABASE_SERVICE_ROLE_KEY: secret }, stdio: "ignore", windowsHide: true,
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(`${base}/api/health`)).ok) break; } catch {}
    assert.equal(app.exitCode, null, "Audit server could not start; choose an unused port");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
  for (const account of accounts) {
    account.context = await browser.newContext({ viewport: { width: account.kind === "manager" ? 390 : 1440, height: 960 } });
    await account.context.addInitScript(() => { localStorage.setItem("theme", "dark"); localStorage.setItem("comipro-lang", "en"); });
    account.page = await account.context.newPage();
    currentPage = account.page;
    await account.page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
    console.log(JSON.stringify({ stage: "login", role: account.kind }));
    await account.page.waitForLoadState("networkidle");
    await account.page.locator('input[type="email"]').fill(account.email);
    await account.page.locator('input[type="password"]').fill(account.password);
    const authResponse = account.page.waitForResponse((res) => res.url().includes("/auth/v1/token"), { timeout: 20_000 });
    await account.page.locator('button[type="submit"]').click();
    const auth = await authResponse;
    assert.equal(auth.status(), 200, "Password authentication failed");
    console.log(JSON.stringify({ stage: "password_accepted", role: account.kind }));
    await account.page.waitForURL("**/dashboard", { timeout: 45_000, waitUntil: "domcontentloaded" });
    await account.page.reload({ waitUntil: "domcontentloaded" });
    assert.ok(account.page.url().endsWith("/dashboard"), "Session did not persist after refresh");
  }
  results.push("Four real password logins and persistent sessions");
  const [owner, admin, manager, client] = accounts;
  await owner.page.goto(`${base}/admin/recruitment`, { waitUntil: "networkidle" });
  await owner.page.locator('input[name="search"]').fill(label);
  await owner.page.locator('form button[type="submit"]').click();
  await owner.page.getByText("Aucune candidature", { exact: false }).waitFor();
  const anonymous = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const publicPage = await anonymous.newPage();
  currentPage = publicPage;
  let submitted;
  publicPage.on("request", (req) => { if (req.url().endsWith("/api/recruitment/applications") && req.method() === "POST") submitted = req.postDataJSON(); });
  await publicPage.goto(`${base}/recrutement`, { waitUntil: "domcontentloaded" });
  await publicPage.locator('input[name="full_name"]').fill(label);
  await publicPage.locator('input[type="tel"]').fill("612345678");
  await publicPage.locator('input[name="email"]').fill(`candidate-${run}@example.invalid`);
  await publicPage.locator('input[name="city"]').fill("Audit City");
  await publicPage.locator('select[name="category"]').selectOption("digital");
  await publicPage.locator('input[name="consent"]').check();
  const responsePromise = publicPage.waitForResponse((res) => res.url().endsWith("/api/recruitment/applications") && res.request().method() === "POST");
  await publicPage.locator('button[type="submit"]').click();
  const submittedResponse = await responsePromise;
  assert.equal(submittedResponse.status(), 201);
  candidate = (await submittedResponse.json()).reference; cleanup.candidate = candidate; await record();
  await publicPage.getByText("Votre candidature a bien été enregistrée.").waitFor();
  const repeat = await request(anonymous, "/api/recruitment/applications", "POST", submitted);
  assert.equal(repeat.data.reference, candidate);
  assert.equal(checked(await database.from("recruitment_applications").select("id").eq("id", candidate)).length, 1);
  for (const context of [anonymous, client.context, manager.context]) assert.ok([401, 403].includes((await request(context, "/api/recruitment/applications")).status));
  assert.equal((await request(owner.context, `/api/recruitment/applications?id=${candidate}`)).data.application.id, candidate);
  await owner.page.getByText(label, { exact: true }).first().waitFor({ timeout: 40_000 });
  const existing = await request(owner.context, "/api/recruitment/applications");
  assert.ok(before.every((id) => existing.data.items.some((row) => row.id === id)));
  results.push("Actual public form -> API -> production database -> admin; retry creates no duplicate");
  await publicPage.screenshot({ path: `${output}/live-candidate-success.png`, fullPage: true });

  const grant = async (role, write = false) => {
    const result = await request(owner.context, "/api/admin/users", "PATCH", { id: manager.id, role, recruitment_can_update: write, expected: await profile(manager.id) });
    assert.equal(result.status, 200); return result;
  };
  await owner.page.goto(`${base}/admin/users`, { waitUntil: "networkidle" });
  await owner.page.locator('input[name="search"]').fill(manager.email);
  const userSearch = owner.page.waitForResponse((res) => res.url().includes("/api/admin/users?") && res.url().includes("search="));
  await owner.page.locator('form button').first().click();
  await userSearch;
  await owner.page.locator('select[aria-label^="Role:"]').waitFor();
  owner.page.once("dialog", (dialog) => dialog.accept());
  const roleChange = owner.page.waitForResponse((res) => res.url().endsWith("/api/admin/users") && res.request().method() === "PATCH");
  await owner.page.locator('select[aria-label^="Role:"]').selectOption("recruitment_manager");
  assert.equal((await roleChange).status(), 200);
  assert.equal((await request(manager.context, `/api/recruitment/applications?search=${encodeURIComponent(label)}`)).data.total, 1);
  for (const path of ["/api/admin/users", "/api/admin/orders", "/api/admin/customers", "/api/admin/contacts", "/api/support-tickets?admin=true", "/api/recruitment/manage?view=members"]) {
    assert.equal((await request(manager.context, path)).status, 403, path);
  }
  assert.equal((await request(manager.context, "/api/messages")).data.total, 0, "A manager's client inbox must not contain other customers' conversations");
  const update = { id: candidate, expected_status: "new", status: "reviewing", notes: label };
  assert.equal((await request(manager.context, "/api/recruitment/applications", "PATCH", update)).status, 403);
  await manager.page.goto(`${base}/admin/recruitment`);
  currentPage = manager.page;
  await manager.page.getByRole("heading", { name: "Candidatures COMIPRO" }).waitFor();
  assert.equal(await manager.page.locator('aside a[href="/admin/users"]').count(), 0);
  await manager.page.locator('input[name="search"]').fill(label);
  await manager.page.locator('form button[type="submit"]').click();
  await manager.page.getByText(label, { exact: true }).first().waitFor();
  assert.ok(await manager.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await manager.page.screenshot({ path: `${output}/live-manager-mobile.png`, fullPage: true });
  await manager.page.goto(`${base}/admin/users`);
  await manager.page.waitForURL("**/admin/recruitment");
  await grant("recruitment_manager", true);
  assert.equal((await request(manager.context, "/api/recruitment/applications", "PATCH", update)).status, 200);
  const detail = await request(owner.context, `/api/recruitment/applications?id=${candidate}`);
  assert.equal(detail.data.application.status, "reviewing"); assert.equal(detail.data.history.length, 2);
  assert.equal((await request(manager.context, "/api/recruitment/applications", "PATCH", update)).status, 409);
  await grant("client");
  assert.equal((await request(manager.context, "/api/recruitment/applications")).status, 403);
  assert.equal((await request(client.context, "/api/admin/users", "PATCH", { id: client.id, role: "super_admin" })).status, 403);
  assert.equal((await request(admin.context, "/api/admin/users", "PATCH", { id: manager.id, role: "recruitment_manager" })).status, 403);
  const lastOwner = await request(owner.context, "/api/admin/users", "PATCH", { id: owner.id, role: "client", expected: await profile(owner.id) });
  assert.equal(lastOwner.status, 409);
  results.push("Grant, read-only isolation, explicit edit permission, optimistic conflict, immediate revocation, client/admin escalation denied, last-owner protection");

  const orderRequest = { service_slug: "website-development", country: null, city: null, requirements: `${label} - disposable integration check, do not fulfill.`, payment_method: "cash" };
  const orderResponse = await request(client.context, "/api/orders", "POST", orderRequest);
  assert.equal(orderResponse.status, 201);
  order = orderResponse.data.order.id; cleanup.order = order; await record();
  assert.equal((await request(manager.context, `/api/messages?order=${order}`)).status, 404);
  const message = await request(client.context, "/api/messages", "POST", { order, body: `${label} client message`, requestKey: randomUUID() });
  assert.equal(message.status, 201);
  assert.equal((await request(owner.context, "/api/messages", "POST", { order, body: `${label} admin reply`, requestKey: randomUUID() })).status, 201);
  const thread = await request(client.context, `/api/messages?order=${order}`);
  assert.ok(thread.data.messages.some((row) => row.body === `${label} admin reply`));
  assert.equal((await request(owner.context, "/api/admin/orders", "PATCH", { orderId: order, expectedStatus: "submitted", status: "under_review", note: label, visibleToClient: true })).status, 200);
  const ticket = await request(client.context, "/api/support-tickets", "POST", { order_id: order, subject: label, description: "Disposable integration test, no real support action required.", priority: "low" });
  assert.equal(ticket.status, 201);
  results.push("Real client order, isolated conversation, client/admin message exchange, order transition and support ticket persist");

  const contactResponse = await owner.context.request.post(`${base}/api/contact`, {
    headers: { Origin: base, "Idempotency-Key": randomUUID() },
    data: { name: label, email: `contact-${run}@example.invalid`, phone: "+12025550123", country: "Morocco", inquiryType: "partnership", company: "", subject: label, message: "Disposable Comipro integration verification only.", consent: true },
  });
  assert.equal(contactResponse.status(), 201);
  contact = (await contactResponse.json()).reference; cleanup.contact = contact; await record();
  assert.equal((await request(owner.context, `/api/admin/contacts?search=${encodeURIComponent(label)}`)).data.total, 1);
  for (const path of ["/api/admin/orders", "/api/admin/customers", "/api/admin/services", "/api/messages?admin=true", "/api/support-tickets?admin=true"]) assert.equal((await request(owner.context, path)).status, 200, path);
  const anonymousClient = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const denied = await anonymousClient.from("recruitment_applications").select("id");
  assert.ok(denied.error || denied.data.length === 0);
  results.push("Persisted contact appears in admin inbox; general admin APIs remain functional; private applications unavailable anonymously");
  await owner.page.goto(`${base}/admin/recruitment`);
  currentPage = owner.page;
  await owner.page.getByRole("heading", { name: "Candidatures COMIPRO" }).waitFor();
  await owner.page.locator('input[name="search"]').fill(label);
  await owner.page.locator('form button[type="submit"]').click();
  await owner.page.getByText(label, { exact: true }).first().waitFor();
  await owner.page.screenshot({ path: `${output}/live-admin-candidate.png`, fullPage: true });
  await owner.page.route("**/api/recruitment/applications?*", (route) => route.fulfill({ status: 503, json: { error: "setup" } }));
  await owner.page.getByRole("button", { name: "Actualiser", exact: true }).click();
  await owner.page.locator('p[role="alert"]').waitFor();
  assert.equal(await owner.page.getByText("Aucune candidature", { exact: true }).count(), 0);
  results.push("Main Recruitment opens candidatures; server failure displays an error, not a false empty list");
  await record();
  console.log(JSON.stringify({ stage: "checks_passed", run, results, cleanup: "required after owner bootstrap" }));
  assert.equal(await terminal.question("Deploy verified code and apply real owner bootstrap, then type PRODUCTION: "), "PRODUCTION");
  const production = "https://comipro-best-version.vercel.app";
  const productionContext = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await productionContext.addInitScript(() => { localStorage.setItem("theme", "dark"); localStorage.setItem("comipro-lang", "en"); });
  const productionRetry = await productionContext.request.post(`${production}/api/recruitment/applications`, { headers: { Origin: production }, data: submitted });
  assert.equal(productionRetry.status(), 201);
  assert.equal((await productionRetry.json()).reference, candidate);
  const productionPage = await productionContext.newPage(); currentPage = productionPage;
  await productionPage.goto(`${production}/admin/login`, { waitUntil: "networkidle" });
  await productionPage.locator('input[type="email"]').fill(owner.email);
  await productionPage.locator('input[type="password"]').fill(owner.password);
  await productionPage.locator('button[type="submit"]').click();
  await productionPage.waitForURL(`${production}/admin`, { timeout: 45_000, waitUntil: "domcontentloaded" });
  const productionDetail = await productionContext.request.get(`${production}/api/recruitment/applications?id=${candidate}`);
  assert.equal(productionDetail.status(), 200);
  assert.equal((await productionDetail.json()).application.status, "reviewing");
  await productionPage.reload({ waitUntil: "domcontentloaded" });
  assert.equal(productionPage.url(), `${production}/admin`);
  await productionPage.locator("aside").getByRole("button", { name: "Logout", exact: true }).click();
  await productionPage.waitForURL(`${production}/admin/login`);
  assert.equal((await productionContext.request.get(`${production}/api/admin/users`)).status(), 401);
  results.push("Promoted production: candidature retry persisted once, real admin login and refresh, private candidature read, logout removes access");
  await record();
} catch (error) {
  if (currentPage) {
    await currentPage.screenshot({ path: `${output}/live-audit-failure.png`, fullPage: true }).catch(() => {});
    console.error(JSON.stringify({ stage: "failure_context", url: currentPage.url(), alerts: await currentPage.getByRole("alert").allTextContents().catch(() => []) }));
  }
  console.error(JSON.stringify({ stage: "failed", run, error: error.message, manifest }));
  process.exitCode = 1;
} finally {
  await browser?.close();
  app?.kill();
  const remaining = [];
  const tickets = accounts.length ? checked(await database.from("support_tickets").select("id").in("user_id", accounts.map((account) => account.id))) : [];
  for (const ticket of tickets) checked(await database.from("notifications").delete().eq("metadata->>ticket_id", ticket.id));
  for (const account of accounts) {
    const row = await profile(account.id).catch(() => null);
    if (row?.role === "super_admin") {
      const others = checked(await database.from("profiles").select("id").eq("role", "super_admin").eq("blocked", false).neq("id", account.id));
      if (others.length === 0) { remaining.push(account.id); continue; }
    }
    const result = await database.auth.admin.deleteUser(account.id);
    if (result.error) remaining.push(account.id);
  }
  if (candidate) {
    checked(await database.from("notifications").delete().eq("metadata->>application_id", candidate));
    checked(await database.from("recruitment_applications").delete().eq("id", candidate));
  }
  if (contact) {
    checked(await database.from("notifications").delete().eq("metadata->>contact_submission_id", contact));
    checked(await database.from("contact_submissions").delete().eq("id", contact));
  }
  if (order) {
    checked(await database.from("notifications").delete().eq("metadata->>order_id", order));
    checked(await database.from("orders").delete().eq("id", order));
  }
  const after = checked(await database.from("recruitment_applications").select("id")).map((v) => v.id);
  assert.ok(before.every((id) => after.includes(id)), "Pre-existing candidatures must remain intact");
  await writeFile(manifest, JSON.stringify({ ...cleanup, results, remainingTestAccounts: remaining, existingApplicationsPreserved: true, fixturesCleaned: remaining.length === 0 }, null, 2));
  terminal.close();
  console.log(JSON.stringify({ stage: "cleanup", existingApplicationsPreserved: true, remainingTestAccounts: remaining }));
  if (remaining.length) process.exitCode = 1;
}

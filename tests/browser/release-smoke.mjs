import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.BROWSER_TEST_URL || "https://comipro-best-version.vercel.app";
const output = "tests/browser/artifacts";
await mkdir(output, { recursive: true });
const results = { base, pages: [], protections: [], viewports: [], providers: [] };
const browser = await chromium.launch({ headless: true,
  ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
try {
  const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: "dark" });
  await context.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("comipro-lang", "en");
  });
  for (const route of ["/", "/services", "/services/website-development", "/services/website-development/order", "/recrutement", "/login", "/signup", "/admin/login", "/forgot-password", "/reset-password", "/contact", "/support", "/track-order", "/privacy", "/sitemap.xml", "/robots.txt"]) {
    const response = await context.request.get(base + route, { timeout: 45000 });
    assert.equal(response.status(), 200, route);
    assert.equal(new URL(response.url()).origin, new URL(base).origin, route);
    assert.equal(response.headers()["x-content-type-options"], "nosniff", route);
    results.pages.push({ route, status: response.status() });
  }
  for (const route of ["/admin", "/admin/recruitment", "/admin/customers", "/admin/messages", "/dashboard", "/dashboard/orders", "/dashboard/messages"]) {
    const response = await context.request.get(base + route, { timeout: 45000 });
    assert.equal(new URL(response.url()).pathname, route.startsWith("/admin") ? "/admin/login" : "/login");
    results.protections.push({ route, destination: new URL(response.url()).pathname });
  }
  const providersResponse = await context.request.get(base + "/api/auth/providers");
  assert.equal(providersResponse.status(), 200);
  results.providers = (await providersResponse.json()).providers;
  assert.ok(Array.isArray(results.providers));
  assert.ok(results.providers.every((provider) => ["google", "apple"].includes(provider)));
  for (const width of [390, 1440]) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 1000 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });
    await page.locator(".site-header img").first().waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('.site-header img')].every((img) => img.complete && img.naturalWidth > 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: `${output}/production-home-${width}.png` });
    await page.goto(base + "/login", { waitUntil: "networkidle", timeout: 60000 });
    for (const [provider, label] of [["google", "Google"], ["apple", "Apple"]]) {
      assert.equal(await page.getByRole("button", { name: new RegExp(label) }).count(), results.providers.includes(provider) ? 1 : 0);
    }
    assert.deepEqual(errors, []);
    results.viewports.push({ width, logo: "loaded", overflow: false, pageErrors: errors.length });
    await page.close();
  }
  await context.close();
} finally {
  await browser.close();
  await writeFile(`${output}/release-results.json`, JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));

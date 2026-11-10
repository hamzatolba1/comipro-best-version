import assert from "node:assert/strict";
import { readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const base = process.env.BROWSER_TEST_URL || "http://localhost:3008";
const output = "tests/browser/artifacts";
await mkdir(output, { recursive: true });
async function discover(directory, segments = []) {
  const routes = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === "api" || entry.name.includes("[")) continue;
      routes.push(...await discover(path.join(directory, entry.name), entry.name.startsWith("(") ? segments : [...segments, entry.name]));
    } else if (entry.name === "page.tsx") routes.push("/" + segments.join("/"));
  }
  return routes;
}
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
const results = { routes: [], viewports: [], tracking: "pending" };
try {
  const context = await browser.newContext();
  for (const route of [...await discover("src/app"), "/services/website-development", "/services/website-development/order", "/services/nonexistent-audit-service"]) {
    const response = await context.request.get(base + route, { timeout: 45000 });
    const result = { route, status: response.status(), destination: new URL(response.url()).pathname };
    results.routes.push(result);
    assert.ok(response.status() < 500, `${route}: ${response.status()}`);
    if (route === "/services/nonexistent-audit-service") assert.equal(response.status(), 404);
    if ((route.startsWith("/admin") && route !== "/admin/login") || route.startsWith("/dashboard")) assert.match(result.destination, /login$/, `${route} must be protected`);
  }
  await context.close();
  for (const width of [360, 390, 768, 1024, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const route of ["/", "/services", "/recrutement", "/track-order", "/admin/login", "/reset-password"]) {
      await page.goto(base + route, { waitUntil: "networkidle", timeout: 60000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} overflows at ${width}`);
      assert.ok(await page.locator("h1").count(), `${route} missing heading`);
      results.viewports.push({ width, route });
    }
    await page.screenshot({ path: `${output}/audit-${width}.png`, fullPage: true });
    assert.deepEqual(errors, [], `browser errors at ${width}`);
    // Only this request is intentionally intercepted: verifies UI failure recovery, not database persistence.
    await page.route("**/api/track-order", (route) => route.abort("failed"));
    await page.goto(base + "/track-order", { waitUntil: "networkidle" });
    await page.getByPlaceholder("CMP-20260722-ABC123").fill("CMP-20260722-ABC123");
    await page.getByPlaceholder("you@company.com").fill("browser-test@example.com");
    await page.getByRole("button", { name: "Check status" }).click();
    await page.locator("main").getByRole("alert").waitFor();
    assert.ok(await page.getByRole("button", { name: "Check status" }).isEnabled());
    results.tracking = "network failure releases loading and displays alert";
    await context.close();
  }
} finally {
  await writeFile(`${output}/audit-results.json`, JSON.stringify(results, null, 2));
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));

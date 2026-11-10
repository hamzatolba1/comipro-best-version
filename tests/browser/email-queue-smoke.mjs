import assert from "node:assert/strict";
import path from "node:path";
import { chromium } from "playwright";
import { startComponentFixture } from "./component-fixture.mjs";

const fixture = await startComponentFixture("email-queue-component", "tests/browser/email-queue-fixture.tsx");
const { base, artifacts } = fixture;
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
const results = [];
let currentPage;
const configuration = { ready: true, missing: [], invalid: [], provider: "resend", deliveryTracking: true };
const now = new Date().toISOString();
const makeItem = (n, properties = {}) => ({
  id: `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`, member_id: null, application_id: "20000000-0000-4000-8000-000000000001",
  kind: "application_received", status: "pending", delivery_status: "pending", terminal: false, attempts: 0, created_at: now, sent_at: null,
  first_attempt_at: null, next_attempt_at: now, last_error: null, provider_id: null, ...properties,
});
const items = [makeItem(1), makeItem(2, { status: "failed", delivery_status: "unknown", attempts: 1, first_attempt_at: now, last_error: "provider_unavailable" }), makeItem(3, { status: "sent", delivery_status: "delivered", terminal: true, attempts: 1, provider_id: "test-provider-only" })];
try {
  for (const language of ["fr", "ar"]) {
    for (const width of [320, 375, 390, 430, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
      await context.addInitScript((language) => localStorage.setItem("comipro-lang", language), language);
      let missing = true;
      let fail = false;
      const mutations = [];
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        assert.equal(url.origin, base, "Isolated component test must never contact external services");
        if (url.pathname !== "/api/recruitment/email") return route.continue();
        const request = route.request();
        const config = missing ? { ...configuration, ready: false, missing: ["RESEND_API_KEY", "SMTP_FROM"], deliveryTracking: false } : configuration;
        if (request.method() === "GET") return route.fulfill({ status: fail ? 503 : 200, json: fail ? { error: "queue_unavailable", configuration: config } : { items: url.searchParams.get("search") ? [] : items, total: url.searchParams.get("search") ? 0 : 27, page: Number(url.searchParams.get("page")), configuration: config } });
        mutations.push({ method: request.method(), body: request.postDataJSON() });
        return route.fulfill({ json: request.method() === "PATCH" ? { ok: true } : { accepted: 1, failed: 0, processed: 1, skipped: 0 } });
      });
      const page = await context.newPage();
      currentPage = page;
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(base, { waitUntil: "networkidle" });
      await page.locator("article").first().waitFor();
      assert.equal(await page.locator("html").getAttribute("dir"), language === "ar" ? "rtl" : "ltr");
      assert.equal(await page.getByRole("button").first().isDisabled(), true);
      assert.ok(await page.getByText("RESEND_API_KEY", { exact: true }).isVisible());
      missing = false;
      const refresh = page.getByRole("button", { name: language === "fr" ? "Actualiser" : "تحديث", exact: true });
      await refresh.click();
      await page.waitForFunction(() => !document.querySelector("button").disabled);
      await page.getByRole("button").first().click();
      await page.getByRole("status").waitFor();
      const retry = page.locator("article").nth(1).getByRole("button");
      await retry.click();
      await page.getByRole("status").waitFor();
      assert.equal(mutations[0].method, "POST");
      assert.deepEqual(mutations[1], { method: "PATCH", body: { id: items[1].id, attempts: 1 } });
      await page.getByRole("button", { name: language === "fr" ? "Suivant" : "التالي", exact: true }).click();
      await page.getByText("27 · 2 / 2", { exact: true }).waitFor();
      await page.getByRole("button", { name: language === "fr" ? "Précédent" : "السابق", exact: true }).click();
      await page.getByText("27 · 1 / 2", { exact: true }).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Overflow at ${width}px ${language}`);
      assert.ok(await page.locator("button,input,select").evaluateAll((elements) => elements.filter((element) => element.getBoundingClientRect().width).every((element) => {
        const rect = element.getBoundingClientRect(); return rect.left >= -1 && rect.right <= innerWidth + 1 && rect.height >= 43;
      })), `Clipped or small controls at ${width}px ${language}`);
      await page.screenshot({ path: path.join(artifacts, `email-queue-${language}-${width}.png`), fullPage: true });
      const search = page.getByRole("textbox");
      await search.fill("10000000-0000-4000-8000-000000000099");
      await page.getByRole("button", { name: language === "fr" ? "Rechercher" : "بحث", exact: true }).click();
      await page.getByText(language === "fr" ? "Aucun e-mail ne correspond à ces filtres." : "لا توجد رسائل مطابقة للفلاتر.").waitFor();
      fail = true;
      await refresh.click();
      await page.getByRole("alert").waitFor();
      assert.equal(errors.length, 0, errors.join("\n"));
      results.push(`${language} ${width}px: configuration, processing, retry, paging, empty/error, overflow and touch targets passed`);
      await context.close();
    }
  }
} catch (error) {
  if (currentPage && !currentPage.isClosed()) {
    await currentPage.screenshot({ path: path.join(artifacts, "email-queue-failure.png"), fullPage: true });
    console.error(await currentPage.locator("body").innerText());
    console.error(await currentPage.locator("button").evaluateAll((elements) => elements.map((element) => ({ text: element.textContent, label: element.getAttribute("aria-label"), disabled: element.disabled }))));
  }
  throw error;
} finally { await browser.close(); await fixture.close(); }
console.log("Isolated UI fixtures only; not live email delivery or real authenticated acceptance.\n" + results.join("\n"));

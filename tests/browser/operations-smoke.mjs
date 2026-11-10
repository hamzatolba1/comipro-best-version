import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const base = process.env.BROWSER_TEST_URL || "http://localhost:3009";
const output = "tests/browser/artifacts";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : {}),
});
const results = [];
try {
  for (const width of [360, 390, 430, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}/services`, { waitUntil: "networkidle" });
    const filters = page.getByTestId("service-filters");
    assert.equal(
      await filters.evaluate((el) => getComputedStyle(el).position),
      "relative",
    );
    await page.getByLabel("Search services").fill("website");
    await page
      .getByRole("button", { name: "Online services", exact: true })
      .click();
    await page.getByLabel("Search services").fill("");
    const category = page.getByLabel("Service category");
    await category.selectOption({ index: 1 });
    assert.notEqual(await category.inputValue(), "All");
    await page
      .getByRole("button", { name: "Offline services", exact: true })
      .click();
    await page.getByLabel("Offline service country").selectOption("Morocco");
    assert.equal(
      await page.getByLabel("Offline service country").inputValue(),
      "Morocco",
    );
    await page
      .getByRole("button", { name: "All services", exact: true })
      .click();
    await page.locator("main article").first().scrollIntoViewIfNeeded();
    await filters.evaluate((el) =>
      window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().bottom + 100,
        behavior: "instant",
      }),
    );
    assert.ok(
      await filters.evaluate((el) => el.getBoundingClientRect().bottom < 0),
      `filters remain over cards at ${width}`,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `overflow ${width}`,
    );
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/service-scroll-${width}.png` });
    results.push(
      `${width}px: search, types, category, country and non-sticky scroll passed`,
    );
    await context.close();
  }
  // Provider responses are intercepted UI fixtures, never a claim of successful real authentication.
  for (const language of ["en", "fr", "ar"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await context.addInitScript(
      (lang) => localStorage.setItem("comipro-lang", lang),
      language,
    );
    const page = await context.newPage();
    let network = false;
    await page.route("**/auth/v1/token*", (route) =>
      network
        ? route.abort("failed")
        : route.fulfill({
            status: 400,
            json: {
              code: 400,
              error_code: "invalid_credentials",
              msg: "Invalid login credentials",
            },
          }),
    );
    await page.goto(`${base}/login?message=password-updated`, {
      waitUntil: "networkidle",
    });
    await page.getByLabel("Email address").fill("test-only@example.com");
    await page
      .getByLabel("Password", { exact: true })
      .fill("not-a-real-password");
    await page.getByRole("button", { name: "Sign In", exact: true }).click();
    const alert = page.locator("form").getByRole("alert");
    await alert.waitFor();
    const invalid = await alert.innerText();
    assert.match(
      invalid,
      language === "en"
        ? /Incorrect email/
        : language === "fr"
          ? /incorrect/
          : /غير صحيحة/,
    );
    network = true;
    await page.getByRole("button", { name: "Sign In", exact: true }).click();
    await page.waitForFunction((previous) => {
      const alert = document.querySelector('form [role="alert"]');
      return alert && alert.textContent !== previous;
    }, invalid);
    assert.ok(
      await page
        .getByRole("button", { name: "Sign In", exact: true })
        .isEnabled(),
    );
    assert.equal(new URL(page.url()).pathname, "/login");
    results.push(
      `${language}: invalid credentials distinguished from network failure; loading released (fixtures)`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ passed: results.length, results }, null, 2));

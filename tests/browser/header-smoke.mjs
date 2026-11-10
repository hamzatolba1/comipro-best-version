import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.BROWSER_TEST_URL || "http://localhost:3007";
await mkdir("tests/browser/artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : {}),
});
const results = [];
try {
  for (const configuration of [
    { width: 1440, language: "en", theme: "dark", reduced: false },
    { width: 1280, language: "fr", theme: "light", reduced: false },
    { width: 1440, language: "ar", theme: "dark", reduced: false },
    { width: 390, language: "en", theme: "dark", reduced: false },
    { width: 360, language: "en", theme: "light", reduced: true },
  ]) {
    const context = await browser.newContext({
      viewport: { width: configuration.width, height: 900 },
      reducedMotion: configuration.reduced ? "reduce" : "no-preference",
    });
    await context.addInitScript(({ language, theme }) => {
      localStorage.setItem("comipro-lang", language);
      localStorage.setItem("theme", theme);
    }, configuration);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: "networkidle", timeout: 120000 });
    await page.waitForFunction(
      ({ language, theme }) =>
        document.documentElement.lang === language &&
        document.documentElement.classList.contains(theme),
      configuration,
    );
    const header = page.locator(".site-header");
    await page.waitForFunction(
      () =>
        document.querySelector('.site-header img[alt="COMIPRO"]')
          ?.naturalWidth > 0,
    );
    assert.equal(
      await page
        .locator(".site-header .brand-logo")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
    const wordmark = await page
      .locator(".site-header .brand-logo-dark-wordmark")
      .evaluate((el) => getComputedStyle(el).display);
    assert.equal(wordmark, configuration.theme === "dark" ? "block" : "none");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "page overflow",
    );
    assert.equal(
      await page.locator('.site-header a[href="/recruitment"]').count(),
      1,
      "public members link is available",
    );
    assert.equal(
      await page.getByTestId("home-members-cta").getAttribute("href"),
      "/recruitment",
      "homepage join CTA opens membership",
    );
    assert.equal(
      await page.getByTestId("home-members-cta").count(),
      1,
      "homepage join CTA is visible in the page structure",
    );
    assert.equal(
      await page.getByTestId("home-careers-cta").getAttribute("href"),
      "/recrutement",
      "homepage careers link stays separate",
    );
    if (configuration.width >= 1440) {
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      assert.ok(await nav.isVisible());
      assert.equal(await nav.locator('[aria-current="page"]').count(), 1);
      assert.ok(
        await header.evaluate((el) =>
          Array.from(
            el.querySelectorAll(".header-nav-link,.header-desktop-actions > a"),
          ).every((link) => {
            const r = link.getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth &&
              r.top >= 0 &&
              r.bottom <= el.getBoundingClientRect().bottom
            );
          }),
        ),
        "header control clipped",
      );
      await header.screenshot({
        path: `tests/browser/artifacts/header-${configuration.language}-${configuration.width}.png`,
      });
      await page.evaluate(() => window.scrollTo(0, 450));
      await page.waitForFunction(
        () =>
          document
            .querySelector(".site-header")
            ?.classList.contains("is-scrolled") &&
          document.querySelector(".site-header-inner")?.getBoundingClientRect()
            .height < 75,
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      await nav.locator('a[href="/services"]').click();
      await page.waitForURL("**/services");
      assert.equal(
        await nav.locator('[aria-current="page"]').getAttribute("href"),
        "/services",
      );
    } else {
      const toggle = page.getByRole("button", { name: "Open menu" });
      await toggle.click();
      const dialog = page.getByRole("dialog", { name: "Mobile navigation" });
      await dialog.waitFor();
      assert.ok(await dialog.locator('a[href="/recruitment"]').isVisible());
      assert.ok(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
        "menu keyboard focus",
      );
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.ok(
        await toggle.evaluate((el) => el === document.activeElement),
        "Escape restores focus",
      );
      await toggle.click();
      await dialog.getByRole("button", { name: "Français" }).click();
      await dialog
        .getByRole("link", { name: "Carrières & collaborations", exact: true })
        .click();
      await page.waitForURL("**/recrutement");
      await dialog.waitFor({ state: "hidden" });
      assert.notEqual(
        await page.evaluate(() => document.body.style.overflow),
        "hidden",
      );
      await header.screenshot({
        path: `tests/browser/artifacts/header-mobile-${configuration.width}.png`,
      });
    }
    assert.deepEqual(errors, [], "client rendering errors");
    results.push(
      `${configuration.width}px ${configuration.language} ${configuration.theme}: logo, navigation, motion, focus and overflow`,
    );
    await context.close();
  }
  console.log(JSON.stringify({ passed: results.length, results }, null, 2));
} finally {
  await browser.close();
}

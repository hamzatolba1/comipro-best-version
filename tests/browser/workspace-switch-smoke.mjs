import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

process.loadEnvFile(".env");
const base = process.env.BROWSER_TEST_URL || "http://localhost:3009";
assert.ok(
  new URL(base).hostname === "localhost",
  "Auth UI fixtures must stay local",
);
const origin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
const ref = new URL(origin).hostname.split(".")[0];
const id = "40000000-0000-4000-8000-000000000001";
const expires = Math.floor(Date.now() / 1000) + 3600;
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const user = {
  id,
  aud: "authenticated",
  role: "authenticated",
  email: "fixture@example.com",
  app_metadata: {},
  user_metadata: { role: "admin" },
  created_at: new Date().toISOString(),
};
const session = {
  access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: id, aud: "authenticated", role: "authenticated", exp: expires })}.Zml4dHVyZQ`,
  refresh_token: "fixture-only",
  expires_at: expires,
  expires_in: 3600,
  token_type: "bearer",
  user,
};
await mkdir("tests/browser/artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : {}),
});
const results = [];
try {
  for (const fixture of [
    { role: "super_admin", blocked: false, width: 1440, language: "en", allowed: true },
    { role: "admin", blocked: false, width: 1280, language: "fr", allowed: true },
    { role: "admin", blocked: false, width: 390, language: "fr", allowed: true, membership: true, grants: ["members.read", "members.update"] },
    { role: "admin", blocked: false, width: 1440, language: "en", allowed: true, recruitment: true, grants: ["recruitment.read", "recruitment.update"] },
    { role: "recruitment_manager", blocked: false, width: 390, language: "en", allowed: true, recruitment: true },
    {
      role: "admin",
      blocked: false,
      width: 1440,
      language: "en",
      allowed: true,
    },
    {
      role: "admin",
      blocked: false,
      width: 390,
      language: "fr",
      allowed: true,
    },
    {
      role: "client",
      blocked: false,
      width: 1440,
      language: "en",
      allowed: false,
    },
    {
      role: "admin",
      blocked: true,
      width: 390,
      language: "ar",
      allowed: false,
    },
    {
      role: "admin",
      blocked: false,
      width: 1440,
      language: "en",
      allowed: false,
      unavailable: true,
    },
  ]) {
    const context = await browser.newContext({
      viewport: { width: fixture.width, height: 900 },
    });
    await context.routeWebSocket("**/*", (socket) => socket.close());
    await context.addCookies([
      {
        name: `sb-${ref}-auth-token`,
        value: `base64-${encode(session)}`,
        url: base,
        sameSite: "Lax",
      },
    ]);
    await context.addInitScript((language) => {
      localStorage.setItem("comipro-lang", language);
      localStorage.setItem("theme", "dark");
    }, fixture.language);
    await context.route(`${origin}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith("/auth/")) return route.fulfill({ json: user });
      if (path === "/rest/v1/rpc/my_permissions") return route.fulfill({ json: fixture.grants ?? (fixture.role === "admin" ? ["platform.manage", "recruitment.read", "recruitment.update", "members.read", "members.update"] : []) });
      if (path === "/rest/v1/profiles")
        return route.fulfill(
          fixture.unavailable
            ? { status: 503, json: { message: "fixture unavailable" } }
            : { json: { role: fixture.role, blocked: fixture.blocked } },
        );
      return route.fulfill({ json: [] });
    });
    const page = await context.newPage();
    const profile = page.waitForResponse((response) =>
      response.url().startsWith(`${origin}/rest/v1/profiles`),
    );
    await page.goto(base, { waitUntil: "networkidle", timeout: 120000 });
    await profile;
    if (fixture.width < 1280)
      await page
        .getByRole("button", { name: "Open menu", exact: true })
        .click();
    const switchLink = page.locator('[data-testid="workspace-switch"]:visible');
    if (fixture.allowed) {
      await switchLink.waitFor();
      assert.equal(await switchLink.getAttribute("href"), fixture.membership ? "/admin/recruitment?tab=members" : fixture.recruitment ? "/admin/recruitment" : "/admin");
      assert.equal(
        await switchLink.innerText(),
        fixture.membership ? "Membres & parrainage" : fixture.recruitment ? "Recruitment" : fixture.language === "fr" ? "Administration" : "Admin panel",
      );
      await page.screenshot({
        path: `tests/browser/artifacts/admin-switch-${fixture.width}.jpg`,
      });
    } else {
      await page.locator('a[href="/dashboard"]:visible').first().waitFor();
      assert.equal(
        await switchLink.count(),
        0,
        "Client metadata, blocked status or unavailable profile must not expose admin UI",
      );
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (fixture.width >= 1280) assert.ok(await page.evaluate(() => {
      const nav = document.querySelector(".header-navigation").getBoundingClientRect();
      const actions = document.querySelector(".header-desktop-actions").getBoundingClientRect();
      return nav.right <= actions.left || actions.right <= nav.left;
    }), "Authenticated header navigation and account actions overlap");
    results.push(
      `${fixture.width}px ${fixture.language}: ${fixture.role}/${fixture.blocked ? "blocked" : fixture.unavailable ? "unavailable" : "active"}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(
  JSON.stringify(
    {
      passed: results.length,
      evidence: "Local UI fixtures only; not a valid live sign-in test",
      results,
    },
    null,
    2,
  ),
);

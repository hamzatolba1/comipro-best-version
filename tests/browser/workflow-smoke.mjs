import assert from "node:assert/strict";
import path from "node:path";
import { chromium } from "playwright";
import { startComponentFixture } from "./component-fixture.mjs";

const mock = path.resolve("tests/browser/workflow-navigation-fixture.tsx");
const fixture = await startComponentFixture("workflow-components", "tests/browser/workflow-fixture.tsx", { "next/navigation$": mock, "next/link$": mock, "next/image$": path.resolve("tests/browser/workflow-image-fixture.tsx"), "@/components/auth-provider$": path.resolve("tests/browser/workflow-auth-fixture.ts"), "@/lib/realtime/use-realtime-refresh$": path.resolve("tests/browser/workflow-auth-fixture.ts") });
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
const id = "10000000-0000-4000-8000-000000000004";
const initial = { authenticated: true, email: "fixture@example.invalid", membership: null, error: null };
const member = (status) => ({ user_id: id, status, created_at: new Date().toISOString(), approved_at: status === "active" ? new Date().toISOString() : null });
const results = [];
let currentPage;
const messages = {
  fr: { pending: "Votre demande d'adhésion a été déposée et attend une vérification manuelle.", active: "Votre adhésion a été approuvée. Vous pouvez accéder à votre espace membres.", rejected: "Votre demande d'adhésion a été refusée. Contactez l'équipe si vous souhaitez demander un réexamen.", unavailable: "Impossible de vérifier votre demande. Réessayez avant de soumettre le formulaire.", careers: "Carrières & collaborations", members: "Membres & parrainage", read: "Consulter", update: "Examiner et modifier", broad: "Accès général à la plateforme", save: "Enregistrer les autorisations" },
  ar: { pending: "تم تقديم طلب عضويتك وهو في انتظار المراجعة اليدوية.", active: "تمت الموافقة على عضويتك. يمكنك الدخول إلى مساحة الأعضاء.", rejected: "تم رفض طلب عضويتك. تواصل مع الفريق إذا رغبت في طلب إعادة المراجعة.", unavailable: "تعذر التحقق من حالة طلبك. أعد المحاولة قبل إرسال النموذج.", careers: "الوظائف والتعاون المهني", members: "الأعضاء والإحالات", read: "عرض", update: "مراجعة وتعديل", broad: "وصول عام إلى المنصة", save: "حفظ الصلاحيات" },
};
async function fit(page, language, width, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: overflow ${language} ${width}`);
  assert.equal(await page.locator("html").getAttribute("dir"), language === "ar" ? "rtl" : "ltr");
  await page.screenshot({ path: path.join(fixture.artifacts, `${label}-${language}-${width}.png`), fullPage: true });
}
async function fillMembership(page, anonymous = false) {
  await page.locator('input[name="full_name"]').fill("Member Test");
  await page.locator('input[name="username"]').fill("member_test");
  await page.locator('input[name="city"]').fill("Rabat");
  await page.locator('input[type="tel"]').fill("612345678");
  await page.locator('input[name="membership_number"]').fill("MEMBER-TEST");
  if (anonymous) { await page.locator('input[name="email"]').fill("fixture@example.invalid"); await page.locator('input[name="password"]').fill("fixture-local-password-only"); }
}
try {
  for (const language of ["fr", "ar"]) for (const width of [320, 375, 390, 430, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    await context.addInitScript(({ language, snapshot }) => { localStorage.setItem("comipro-lang", language); window.workflowSnapshot = snapshot; }, { language, snapshot: initial });
    let persisted = structuredClone(initial);
    let stall = false;
    let release;
    let staleStarted;
    const staleRequest = new Promise((resolve) => { staleStarted = resolve; });
    const mutations = [];
    let anonymousCase = "";
    const permissionSaves = [];
    const careerItem = { id: "20000000-0000-4000-8000-000000000001", full_name: "Career Test", phone: "+212612345678", email: "", city: "Rabat", category: "digital", status: "new", experience: "", motivation: "", notes: "", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    await context.route("**/*", async (route) => {
      const request = route.request(); const url = new URL(request.url());
      assert.equal(url.origin, fixture.base, "Workflow fixtures cannot contact production or external services");
      if (url.pathname === "/api/recruitment/membership") {
        const snapshot = structuredClone(persisted);
        if (stall) { stall = false; staleStarted(); await new Promise((resolve) => { release = resolve; }); }
        return route.fulfill({ status: snapshot.error ? 503 : 200, json: snapshot });
      }
      if (url.pathname === "/api/recruitment/auth") {
        const body = request.postDataJSON(); assert.equal(body.action, "register"); mutations.push(body);
        if (anonymousCase === "failed") return route.fulfill({ status: 503, json: { error: "failed" } });
        if (anonymousCase === "verify") return route.fulfill({ json: { ok: true, verifyOrLogin: true } });
        if (anonymousCase === "saved") return route.fulfill({ json: { ok: true, authenticated: false, verificationRequired: true, membership: member("pending") } });
        persisted = { ...initial, membership: member("pending") };
        return route.fulfill({ json: { ok: true, authenticated: true, membership: persisted.membership } });
      }
      if (url.pathname === "/api/recruitment/applications") {
        if (request.method() === "GET") return route.fulfill({ json: url.searchParams.has("id") ? { application: careerItem, history: [] } : { items: [careerItem], total: 1, recent: 1, summary: { new: careerItem.status === "new" ? 1 : 0, reviewing: careerItem.status === "reviewing" ? 1 : 0, shortlisted: 0, accepted: 0, rejected: 0 } } });
        if (request.method() === "PATCH") {
          const body = request.postDataJSON(); assert.equal(body.expected_status, careerItem.status); careerItem.status = body.status; careerItem.notes = body.notes;
          return route.fulfill({ json: { ok: true } });
        }
        mutations.push(request.postDataJSON());
        return route.fulfill({ status: 201, json: { ok: true, reference: "20000000-0000-4000-8000-000000000001" } });
      }
      if (url.pathname === "/api/admin/permissions") {
        if (request.method() === "PATCH") { permissionSaves.push(request.postDataJSON()); return route.fulfill({ json: { ok: true } }); }
        return route.fulfill({ json: { permissions: ["email.manage", "platform.manage"] } });
      }
      return route.continue();
    });
    const page = await context.newPage(); currentPage = page;
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${fixture.base}/?view=member`, { waitUntil: "networkidle" });
    await page.locator('input[name="membership_number"]').waitFor();
    assert.equal(mutations.length, 0, "Opening registration must never submit an application");
    assert.equal(await page.getByText(messages[language].pending, { exact: true }).count(), 0, "No pending message before submission");
    assert.equal(await page.locator('input[name="membership_number"]').getAttribute("required"), null);
    await fit(page, language, width, "membership-empty");
    await fillMembership(page);
    stall = true;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await staleRequest;
    await page.locator('button[type="submit"]').click();
    await page.getByText(messages[language].pending, { exact: true }).waitFor();
    release();
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator("form").count(), 0, "An older no-request GET must not overwrite a saved request");
    assert.equal(mutations.length, 1);
    assert.equal(mutations[0].payload.membership_number, "MEMBER-TEST");
    assert.equal(mutations[0].payload.phone, "+212612345678");
    assert.equal("role" in mutations[0].payload, false);
    await fit(page, language, width, "membership-pending");
    for (const status of ["active", "rejected"]) {
      persisted = { ...initial, membership: member(status) };
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page.getByText(messages[language][status], { exact: true }).waitFor();
      assert.equal(await page.locator("form").count(), 0);
    }
    persisted = { ...initial, error: "unavailable" };
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.getByRole("alert").filter({ hasText: messages[language].unavailable }).waitFor();
    assert.equal(await page.locator("form").count(), 0, "Database failure cannot become an empty application form");

    await page.goto(`${fixture.base}/?view=careers`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: messages[language].careers, exact: true }).waitFor();
    const start = mutations.length;
    await page.locator('input[name="full_name"]').fill("Career Test");
    await page.locator('input[type="tel"]').fill("612345678");
    await page.locator('input[name="city"]').fill("Rabat");
    await page.locator('select[name="category"]').selectOption("digital");
    await page.locator('input[name="consent"]').check();
    assert.equal(await page.locator('input[name="password"]').count(), 0);
    assert.equal(await page.locator('input[name="membership_number"]').count(), 0);
    await fit(page, language, width, "careers-form");
    await page.locator('button[type="submit"]').click();
    await page.getByRole("status").waitFor();
    assert.equal(mutations.length, start + 1);
    assert.equal(mutations.at(-1).email, "");
    assert.equal(mutations.at(-1).language, language);
    assert.equal("action" in mutations.at(-1), false, "Career submission cannot call membership register");
    assert.ok(await page.getByRole("link", { name: language === "fr" ? "Découvrir nos services" : "استكشاف خدماتنا", exact: true }).isVisible());

    await page.goto(`${fixture.base}/?view=permissions`, { waitUntil: "networkidle" });
    await page.getByRole("dialog").waitFor();
    await page.getByRole("checkbox", { name: messages[language].broad }).uncheck();
    const group = page.getByRole("group", { name: messages[language].members });
    await group.getByRole("checkbox", { name: messages[language].update, exact: true }).check();
    assert.equal(await group.getByRole("checkbox", { name: messages[language].read, exact: true }).isChecked(), true);
    const careerGroup = page.getByRole("group", { name: messages[language].careers });
    assert.equal(await careerGroup.getByRole("checkbox", { name: messages[language].read, exact: true }).isChecked(), false);
    await fit(page, language, width, "workflow-permissions");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: messages[language].save, exact: true }).click();
    await page.getByText("Closed", { exact: true }).waitFor();
    assert.deepEqual([...permissionSaves[0].desired].sort(), ["email.manage", "members.read", "members.update"]);
    assert.deepEqual(permissionSaves[0].expected, ["email.manage", "platform.manage"]);
    await page.goto(`${fixture.base}/?view=pipeline`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: language === "fr" ? "Ouvrir" : "فتح", exact: true }).click();
    const detail = page.getByRole("dialog");
    await detail.locator("select").selectOption("reviewing");
    await detail.locator("textarea").fill("Reviewed in isolated fixture");
    await detail.getByRole("button", { name: language === "fr" ? "Enregistrer" : "حفظ", exact: true }).click();
    await detail.getByRole("status").waitFor();
    assert.equal(careerItem.status, "reviewing");
    await fit(page, language, width, "career-pipeline");
    await detail.getByRole("button", { name: language === "fr" ? "Fermer" : "إغلاق", exact: true }).click();
    persisted = { authenticated: false, email: null, membership: null, error: null };
    for (const scenario of ["failed", "verify", "saved"]) {
      anonymousCase = scenario;
      await page.goto(`${fixture.base}/?view=member&anonymous=1`, { waitUntil: "networkidle" });
      await page.locator('input[name="password"]').waitFor();
      await fillMembership(page, true);
      await page.locator('button[type="submit"]').click();
      if (scenario === "failed") {
        await page.getByRole("alert").waitFor();
        assert.equal(await page.locator('input[name="full_name"]').inputValue(), "Member Test");
        assert.equal(await page.getByText(messages[language].pending, { exact: true }).count(), 0);
      } else if (scenario === "verify") {
        await page.getByRole("status").waitFor();
        assert.equal(await page.getByText(messages[language].pending, { exact: true }).count(), 0, "Obfuscated signup success is not a confirmed membership");
      } else {
        await page.getByText(messages[language].pending, { exact: true }).waitFor();
        assert.equal(await page.locator("form").count(), 0);
      }
    }
    assert.equal(errors.length, 0, errors.join("\n"));
    results.push(`${language} ${width}px: explicit submission, persisted statuses, stale/error handling, careers isolation, permissions and layout passed`);
    await context.close();
  }
} catch (error) {
  if (currentPage && !currentPage.isClosed()) { await currentPage.screenshot({ path: path.join(fixture.artifacts, "workflow-failure.png"), fullPage: true }); console.error(await currentPage.locator("body").innerText()); }
  throw error;
} finally { await browser.close(); await fixture.close(); }
console.log("Isolated real components with mocked APIs; not live Auth/email delivery.\n" + results.join("\n"));

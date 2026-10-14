import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.BROWSER_TEST_URL || "http://localhost:3007";
const output = "tests/browser/artifacts";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : {}),
});
const results = [];
let currentPage;
try {
  for (const width of [390,1440]) {
    const context=await browser.newContext({viewport:{width,height:900}});
    await context.addInitScript(theme=>localStorage.setItem("theme",theme),width===1440?"dark":"light");
    const page=await context.newPage();currentPage=page;
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    let attempts=0;const submissions=[];
    await page.route("**/api/recruitment/applications",async route=>{
      submissions.push(route.request().postDataJSON());attempts++;
      await route.fulfill({status:attempts===1?503:201,json:attempts===1?{error:"setup"}:{ok:true,reference:"40000000-0000-4000-8000-000000000001"}});
    });
    await page.goto(`${base}/recrutement`,{waitUntil:"networkidle"});
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('img[alt="COMIPRO"]')).every(img=>img.complete && img.naturalWidth>0));
    if(width===390){await page.getByRole("button",{name:"Open menu"}).click();assert.ok(await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Recrutement",exact:true}).isVisible());await page.getByRole("button",{name:"Close menu"}).click();}
    await page.locator('input[name="full_name"]').fill("Candidate Browser");
    await page.locator('input[type="tel"]').fill("612345678");
    await page.locator('input[name="city"]').fill("Rabat");
    await page.locator('select[name="category"]').selectOption("digital");
    assert.equal(await page.locator('input[name="consent"]').isChecked(),false);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:`${output}/candidate-form-${width}.png`,fullPage:true});
    await page.locator('input[name="consent"]').check();
    await page.locator('button[type="submit"]').click();
    await page.getByRole("form",{name:"Candidature COMIPRO"}).getByRole("alert").waitFor();
    assert.equal(await page.locator('input[name="full_name"]').inputValue(),"Candidate Browser");
    await page.locator('button[type="submit"]').click();
    await page.getByText("Votre candidature a bien été enregistrée.").waitFor();
    assert.equal(submissions[0].submission_id,submissions[1].submission_id);
    assert.equal(submissions[1].phone,"+212612345678");
    assert.equal(submissions[1].consent,true);
    assert.equal(submissions[1].email,"");
    assert.equal("role" in submissions[1],false);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    await page.screenshot({path:`${output}/candidate-success-${width}.png`,fullPage:true});
    results.push(`candidate ${width}px: public form, error preservation, idempotent retry, confirmed success`);
    await context.close();
  }
  for (const language of ["fr", "ar"]) {
    for (const viewport of [
      { width: 1440, height: 1000 },
      { width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({ viewport });
      await context.addInitScript((lang) => {
        localStorage.setItem("comipro-lang", lang);
        localStorage.setItem("theme", "dark");
      }, language);
      const page = await context.newPage();
      currentPage = page;
      console.log(`Checking ${language} at ${viewport.width}px`);
      const errors = [];
      page.on("pageerror", (error) => {
        errors.push(error.message);
        console.error(error.message.slice(0, 500));
      });
      await page.goto(`${base}/recruitment/register`, {
        waitUntil: "networkidle",
        timeout: 120000,
      });
      assert.ok(
        await page.locator('input[name="membership_number"]').isVisible(),
      );
      await page.waitForFunction(
        (dir) =>
          document.querySelector(".recruitment")?.getAttribute("dir") === dir,
        language === "ar" ? "rtl" : "ltr",
      );
      await page
        .locator('button[title="Mode clair"],button[title="الوضع الفاتح"]')
        .waitFor();
      assert.equal(
        await page.locator(".recruitment").getAttribute("dir"),
        language === "ar" ? "rtl" : "ltr",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "registration horizontal overflow",
      );
      await page.screenshot({
        path: `${output}/register-${language}-${viewport.width}.png`,
        fullPage: true,
        caret: "initial",
      });

      // UI fixtures never create production leads. PostgreSQL permissions are covered by the database tests.
      let interest = null;
      let submitted = null;
      await page.route("**/api/recruitment/journey", async (route) => {
        const request = route.request();
        if (request.method() === "PATCH")
          interest = request.postDataJSON().interest;
        if (request.method() === "PUT") submitted = request.postDataJSON();
        await route.fulfill({
          json:
            request.method() === "PUT"
              ? { ok: true, reference: "browser-test" }
              : { journey: { interest, submitted: false } },
        });
      });
      await page.goto(`${base}/recruitment/r/${"a".repeat(36)}`, {
        waitUntil: "networkidle",
        timeout: 120000,
      });
      await page.locator('input[value="both"]').check();
      const button = page.locator("main button.r-button");
      await button.click();
      assert.equal(interest, "both");
      await page.locator("main button.r-secondary").click();
      await page
        .locator('input[name="full_name"]')
        .fill(language === "ar" ? "زائر اختبار" : "Visiteur Test");
      await page.locator('input[type="tel"]').fill("612345678");
      await page.locator('input[name="city"]').fill("Rabat");
      await page.locator('input[name="country"]').fill("Maroc");
      assert.equal(
        await page.locator('input[name="consent"]').isChecked(),
        false,
      );
      assert.equal(
        await page.locator('input[name="interest"]').count(),
        0,
        "interest is not asked again",
      );
      await page.screenshot({
        path: `${output}/contact-${language}-${viewport.width}.png`,
        fullPage: true,
      });
      await page.locator('input[name="consent"]').check();
      await page.locator('button[type="submit"]').click();
      await page.waitForFunction(
        () => !document.querySelector('input[name="full_name"]'),
      );
      assert.equal(submitted.consent, true);
      assert.equal(submitted.email, "");
      assert.equal(submitted.language, language);
      assert.equal(submitted.phone, "+212612345678");
      assert.equal("member_id" in submitted, false);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "confirmation horizontal overflow",
      );
      await page.screenshot({
        path: `${output}/confirmation-${language}-${viewport.width}.png`,
        fullPage: true,
      });
      assert.deepEqual(
        errors,
        [],
        `client errors (${language}, ${viewport.width})`,
      );
      results.push(
        `${language} ${viewport.width}px: registration, referral flow, explicit consent, optional email, confirmation`,
      );
      await context.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const path of [
    "/",
    "/services",
    "/recrutement",
    "/recrutement/confidentialite",
    "/login",
    "/admin/login",
    "/recruitment/login",
    "/recruitment/privacy",
    "/recruitment/reset-password",
  ]) {
    const response = await page.goto(`${base}${path}`, {
      waitUntil: "networkidle",
      timeout: 120000,
    });
    assert.equal(response.status(), 200, path);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `overflow ${path}`,
    );
    results.push(`${path}: 200, no mobile page overflow`);
  }
  console.log(JSON.stringify({ passed: results.length, results }, null, 2));
} catch (error) {
  if (currentPage && !currentPage.isClosed()) {
    console.error(
      (await currentPage.locator("body").innerText()).slice(0, 2000),
    );
    await currentPage
      .screenshot({
        path: `${output}/failure.png`,
        fullPage: true,
        timeout: 10000,
      })
      .catch(() => {});
  }
  throw error;
} finally {
  await browser.close();
}

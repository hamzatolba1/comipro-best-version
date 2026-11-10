import assert from "node:assert/strict";
import test from "node:test";
import { authText } from "../src/i18n/auth.ts";
import { adminPageText } from "../src/i18n/admin-pages.ts";
import { dashboardText } from "../src/i18n/dashboard.ts";
import { dashboardPageText } from "../src/i18n/dashboard-pages.ts";
import { marketplaceText } from "../src/i18n/marketplace.ts";
import { publicText } from "../src/i18n/public.ts";

const locales = ["en", "fr", "ar"] as const;
const keys = (value: object) => Object.keys(value).sort();

test("authentication copy has consistent fields in English, French, and Arabic", () => {
  for (const locale of locales) {
    assert.deepEqual(keys(authText.en), keys(authText[locale]));
    assert.deepEqual(keys(authText.en.countries), keys(authText[locale].countries));
    assert.deepEqual(keys(authText.en.adminLogin), keys(authText[locale].adminLogin));
  }
});

test("client dashboard copy and order statuses cover all locales", () => {
  for (const locale of locales) {
    assert.deepEqual(keys(dashboardText.en), keys(dashboardText[locale]));
    assert.deepEqual(keys(dashboardText.en.statuses), keys(dashboardText[locale].statuses));
    assert.equal(dashboardText[locale].nav.length, 10);
  }
  for (const locale of locales) {
    assert.deepEqual(keys(dashboardPageText.en.profile), keys(dashboardPageText[locale].profile));
    assert.deepEqual(keys(dashboardPageText.en.orders), keys(dashboardPageText[locale].orders));
    assert.deepEqual(keys(dashboardPageText.en.notifications), keys(dashboardPageText[locale].notifications));
    assert.deepEqual(keys(dashboardPageText.en.serviceOrder), keys(dashboardPageText[locale].serviceOrder));
    assert.deepEqual(keys(dashboardPageText.en.serviceManagement), keys(dashboardPageText[locale].serviceManagement));
    assert.deepEqual(keys(dashboardPageText.en.serviceManagement.list), keys(dashboardPageText[locale].serviceManagement.list));
    assert.deepEqual(keys(dashboardPageText.en.serviceManagement.form), keys(dashboardPageText[locale].serviceManagement.form));
    assert.deepEqual(keys(dashboardPageText.en.serviceManagement.categoryLabels), keys(dashboardPageText[locale].serviceManagement.categoryLabels));
  }
});

test("service marketplace labels, categories, and countries cover all locales", () => {
  for (const locale of locales) {
    assert.deepEqual(keys(marketplaceText.en), keys(marketplaceText[locale]));
    assert.deepEqual(keys(marketplaceText.en.categories), keys(marketplaceText[locale].categories));
    assert.deepEqual(keys(marketplaceText.en.countryNames), keys(marketplaceText[locale].countryNames));
    assert.match(marketplaceText[locale].available(2), /2/);
  }
});

test("public country, contact, tracking, and not-found copy covers all locales", () => {
  for (const locale of locales) {
    assert.deepEqual(keys(publicText.en), keys(publicText[locale]));
    for (const section of ["countries", "contact", "contactForm", "tracking", "notFound", "serviceDetail"] as const)
      assert.deepEqual(keys(publicText.en[section]), keys(publicText[locale][section]));
    assert.deepEqual(keys(publicText.en.countryNames), keys(publicText[locale].countryNames));
    assert.deepEqual(keys(publicText.en.contactForm.options), keys(publicText[locale].contactForm.options));
    assert.deepEqual(keys(publicText.en.contactForm.countryNames), keys(publicText[locale].contactForm.countryNames));
    assert.deepEqual(keys(publicText.en.tracking.serviceTypes), keys(publicText[locale].tracking.serviceTypes));
  }
});

test("admin page and service catalog copy has matching locale coverage", () => {
  for (const locale of locales) {
    assert.deepEqual(keys(adminPageText.en), keys(adminPageText[locale]));
    assert.deepEqual(keys(adminPageText.en.routes), keys(adminPageText[locale].routes));
    for (const route of keys(adminPageText.en.routes) as (keyof typeof adminPageText.en.routes)[]) {
      assert.deepEqual(keys(adminPageText.en.routes[route]), keys(adminPageText[locale].routes[route]));
    }
    assert.deepEqual(keys(adminPageText.en.serviceManager), keys(adminPageText[locale].serviceManager));
  }
});

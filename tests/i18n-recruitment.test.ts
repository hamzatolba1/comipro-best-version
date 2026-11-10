import assert from "node:assert/strict";
import test from "node:test";
import { recruitmentText } from "../src/lib/recruitment/content.ts";
import { applicationSchema } from "../src/lib/recruitment/applications.ts";
import { localizedRecruitmentValue, settingsSchema } from "../src/lib/recruitment/domain.ts";
import { portalConfigurationSchema } from "../src/lib/opportunities/domain.ts";

const locales = ["en", "fr", "ar"] as const;

function keys(value: object) {
  return Object.keys(value).sort();
}

test("recruitment interface dictionaries provide the same top-level keys in all locales", () => {
  assert.deepEqual(keys(recruitmentText.en), keys(recruitmentText.fr));
  assert.deepEqual(keys(recruitmentText.en), keys(recruitmentText.ar));
});

test("public application validation accepts each supported interface language", () => {
  const application = {
    submission_id: "972af48e-776b-4b8d-8a96-5e8aeb498bc2",
    full_name: "Taylor Visitor",
    phone: "+212612345678",
    email: "",
    city: "Rabat",
    category: "digital",
    experience: "",
    motivation: "",
    consent: true,
  };
  for (const language of locales)
    assert.equal(applicationSchema.safeParse({ ...application, language }).success, true, language);
});

test("English member-intake content is supported while older two-language records remain valid", () => {
  const localized = { fr: "Bonjour", ar: "مرحبا" };
  assert.equal(localizedRecruitmentValue(localized, "en"), "Bonjour");
  assert.equal(localizedRecruitmentValue({ ...localized, en: "Hello" }, "en"), "Hello");
  assert.equal(settingsSchema.shape.headline.safeParse(localized).success, true);
  assert.equal(settingsSchema.shape.headline.safeParse({ ...localized, en: "Hello" }).success, true);

  const portal = {
    open: false,
    accept_applications: false,
    registration_enabled: false,
    maintenance: false,
    manual_approval: true,
    privacy_contact: "",
    maintenance_message: localized,
  };
  assert.equal(portalConfigurationSchema.safeParse(portal).success, true);
});

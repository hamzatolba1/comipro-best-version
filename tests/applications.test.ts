import test from "node:test";
import assert from "node:assert/strict";
import {
  applicationSchema,
  applicationFiltersSchema,
  applicationUpdateSchema,
} from "../src/lib/recruitment/applications.ts";
const application = {
  submission_id: "40000000-0000-4000-8000-000000000001",
  full_name: " Candidate Test ",
  phone: "+212612345678",
  email: "CANDIDATE@example.com",
  city: "Rabat",
  category: "digital",
  experience: "",
  motivation: "",
  consent: true,
};
test("candidate form normalizes contact details and accepts optional professional fields", () => {
  const value = applicationSchema.parse(application);
  assert.equal(value.full_name, "Candidate Test");
  assert.equal(value.email, "candidate@example.com");
  const { email: omitted, ...withoutEmail } = application;
  void omitted;
  assert.equal(applicationSchema.parse(withoutEmail).email, "");
  assert.equal(
    applicationSchema.safeParse({ ...application, email: "" }).success,
    true,
  );
});
test("candidate form rejects forged roles, invalid contact and missing consent", () => {
  for (const payload of [
    { ...application, consent: false },
    { ...application, role: "admin" },
    { ...application, phone: "123" },
    { ...application, category: "invented" },
    { ...application, motivation: "<script>" },
    { ...application, experience: "x".repeat(4001) },
  ])
    assert.equal(applicationSchema.safeParse(payload).success, false);
});
test("candidate filters and updates validate pagination, statuses and field bounds", () => {
  assert.equal(applicationFiltersSchema.parse({}).page, 1);
  assert.equal(applicationFiltersSchema.safeParse({ page: 0 }).success, false);
  assert.equal(
    applicationUpdateSchema.safeParse({
      id: application.submission_id,
      expected_status: "new",
      status: "accepted",
      notes: "Reviewed",
    }).success,
    true,
  );
  assert.equal(
    applicationUpdateSchema.safeParse({
      id: application.submission_id,
      expected_status: "new",
      status: "admin",
      notes: "",
    }).success,
    false,
  );
});

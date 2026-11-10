import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adminShellText } from "../src/i18n/admin-shell.ts";

const read = (path: string) => readFileSync(path, "utf8");

test("admin navigation separates user accounts, member network, and job applications", () => {
  const shell = read("src/components/admin/admin-shell.tsx");
  const network = read("src/components/recruitment/admin.tsx");
  const applicationRoute = read("src/app/admin/(recruitment)/recruitment/applications/page.tsx");
  const networkRoute = read("src/app/admin/(recruitment)/recruitment/page.tsx");
  const usersPage = read("src/app/admin/(panel)/users/page.tsx");

  assert.match(shell, /key: "users"/);
  assert.match(shell, /key: "recruitment"/);
  assert.match(shell, /key: "applications"/);
  for (const language of ["fr", "en", "ar"] as const) {
    assert.ok(adminShellText[language].accounts);
    assert.ok(adminShellText[language].network);
    assert.ok(adminShellText[language].applications);
  }
  assert.equal(adminShellText.en.accounts, "User accounts");
  assert.equal(adminShellText.en.network, "Member network");
  assert.equal(adminShellText.en.applications, "Job applications");
  assert.doesNotMatch(network, /CandidateWorkspace/);
  assert.match(network, /MemberApplications/);
  assert.match(applicationRoute, /CandidateWorkspace/);
  assert.match(networkRoute, /redirect\("\/admin\/recruitment\/applications"\)/);
  assert.match(usersPage, /Career applications are separate/);
});

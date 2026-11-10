import React from "react";
import { createRoot } from "react-dom/client";
import { LanguageProvider } from "../../src/i18n/language-context";
import { MemberAuth } from "../../src/components/recruitment/member-auth";
import { CareerPage } from "../../src/components/recruitment/career-page";
import { WorkflowPermissions } from "../../src/components/admin/workflow-permissions";
import { CandidateWorkspace } from "../../src/components/recruitment/candidate-workspace";
import type { MembershipSnapshot } from "../../src/lib/recruitment/membership";

declare global { interface Window { workflowSnapshot: MembershipSnapshot; workflowClosed: boolean } }
function Fixture() {
  const mode = new URLSearchParams(location.search).get("view");
  const [closed, setClosed] = React.useState(false);
  if (mode === "careers") return <CareerPage/>;
  if (mode === "pipeline") return <main className="mx-auto min-w-0 max-w-7xl px-4 py-8"><CandidateWorkspace/></main>;
  if (mode === "permissions") return closed ? <p>Closed</p> : <WorkflowPermissions target="10000000-0000-4000-8000-000000000003" name="Test workflow administrator" onClose={() => { window.workflowClosed = true; setClosed(true); }}/>;
  const snapshot = new URLSearchParams(location.search).has("anonymous") ? { authenticated: false, email: null, membership: null, error: null } : window.workflowSnapshot;
  return <main className="recruitment mx-auto max-w-7xl px-4 py-8 sm:px-8"><MemberAuth register existingEmail={snapshot.email ?? undefined} initialMembership={snapshot}/></main>;
}
createRoot(document.getElementById("root")!).render(<LanguageProvider><Fixture/></LanguageProvider>);

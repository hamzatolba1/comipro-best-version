import React from "react";
import { createRoot } from "react-dom/client";
import { LanguageProvider } from "../../src/i18n/language-context";
import { EmailQueue } from "../../src/components/recruitment/email-queue";

// Isolated component fixture only. No test route or authentication bypass is added to the application.
createRoot(document.getElementById("root")!).render(
  <LanguageProvider><main className="recruitment recruitment-admin mx-auto max-w-6xl p-4 sm:p-8"><EmailQueue/></main></LanguageProvider>,
);

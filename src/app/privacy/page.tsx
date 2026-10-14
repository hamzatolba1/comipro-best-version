import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Privacy Policy | Comipro",
  description: "How Comipro handles personal data for accounts, orders, contact forms, support, and service delivery.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="This template explains the personal data Comipro collects to operate accounts, orders, support, and service coordination."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Data we collect", body: "Comipro may collect account details, contact information, order briefs, service preferences, support messages, uploaded files, payment-proof metadata, and technical security logs needed to operate the platform." },
        { title: "How data is used", body: "Data is used to authenticate users, process service requests, coordinate support, track orders, review payments, prevent abuse, improve the platform, and meet operational or legal obligations." },
        { title: "Access and security", body: "Client data is protected by authentication, role checks, row-level security policies, private storage patterns, and administrative audit logs where implemented." },
        { title: "User rights", body: "Users may request access, correction, deletion, or restriction of their personal data subject to applicable law and legitimate operational requirements." },
      ]}
    />
  );
}

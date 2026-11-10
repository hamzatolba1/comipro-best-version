import type { Metadata } from "next";
import { ContactPageContent } from "@/components/contact/contact-page-content";

export const metadata: Metadata = {
  title: "Contact | Comipro",
  description: "Contact Comipro for service requests, support, and international business coordination.",
};

export default function ContactPage() {
  return <ContactPageContent />;
}

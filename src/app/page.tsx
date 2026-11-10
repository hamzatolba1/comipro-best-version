import { Footer } from "@/components/layout/footer";
import { Benefits } from "@/components/sections/benefits";
import { ContactCTA } from "@/components/sections/contact-cta";
import { FAQ } from "@/components/sections/faq";
import { Features } from "@/components/sections/features";
import { Hero } from "@/components/sections/hero";
import { HowItWorks } from "@/components/sections/how-it-works";
import { Problems } from "@/components/sections/problems";
import { SocialProof } from "@/components/sections/social-proof";
import { Solutions } from "@/components/sections/solutions";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Hero />
      <Problems />
      <Solutions />
      <Features />
      <HowItWorks />
      <Benefits />
      <SocialProof />
      <FAQ />
      <ContactCTA />
      <Footer />
    </>
  );
}

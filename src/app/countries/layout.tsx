import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Countries | Comipro",
  description: "Comipro offline service availability in Morocco, France, and Mauritania.",
};

export default function CountriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}

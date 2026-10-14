import { ServiceMarketplace } from "@/components/services/service-marketplace";
import { getPublicServices } from "@/lib/services/dynamic";

export const metadata = {
    title: "Online Services | Comipro",
    description: "Digital marketing, design, development, business, and AI services from Comipro.",
};

export default async function OnlineServicesPage() {
    const services = await getPublicServices();

    return <ServiceMarketplace services={services} initialType="online" compactHero />;
}

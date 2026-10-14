import { ServiceMarketplace } from "@/components/services/service-marketplace";
import { getPublicServices } from "@/lib/services/dynamic";

export const metadata = {
    title: "Offline Services | Comipro",
    description: "Country-based offline services in Morocco, France, and Mauritania.",
};

export default async function OfflineServicesPage() {
    const services = await getPublicServices();

    return <ServiceMarketplace services={services} initialType="offline" compactHero />;
}

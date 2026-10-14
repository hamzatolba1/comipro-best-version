import { ServiceMarketplace } from "@/components/services/service-marketplace";
import { getPublicServices } from "@/lib/services/dynamic";

export const metadata = {
    title: "Services Marketplace | Comipro",
    description: "Browse Comipro online and offline services before creating an account. Order only when you are ready.",
};

export default async function ServicesPage() {
    const services = await getPublicServices();

    return <ServiceMarketplace services={services} />;
}

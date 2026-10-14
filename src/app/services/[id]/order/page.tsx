import { getPublicServiceBySlug } from "@/lib/services/dynamic";
import OrderBooking from "@/components/services/order-booking";
import { notFound, redirect } from "next/navigation";
export default async function BookingPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params; const service=await getPublicServiceBySlug(id);
  if(!service)notFound();if(service.externalUrl)redirect(service.externalUrl);
  return <OrderBooking service={service}/>;
}

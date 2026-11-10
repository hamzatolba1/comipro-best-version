import { requireAdminPage } from "@/lib/auth/server";
import { CustomerWorkspace } from "@/components/admin/customer-workspace";
import { notFound } from "next/navigation";
import { z } from "zod";
export default async function CustomerPage({params}:{params:Promise<{id:string}>}) {
  await requireAdminPage(); const {id}=await params;
  if(!z.uuid().safeParse(id).success) notFound();
  return <CustomerWorkspace id={id}/>;
}

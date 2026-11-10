import { requireAdminPage } from "@/lib/auth/server";
import { CustomerWorkspace } from "@/components/admin/customer-workspace";
export default async function CustomersPage() { await requireAdminPage(); return <CustomerWorkspace />; }

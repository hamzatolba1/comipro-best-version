"use client";
import { useRouter } from "next/navigation";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
export function LiveAdminRefresh() {
  const router = useRouter();
  useRealtimeRefresh(
    "admin-overview",
    [
      { table: "orders" },
      { table: "messages" },
      { table: "notifications" },
      { table: "profiles" },
      { table: "recruitment_members" },
      { table: "portal_applications" },
      { table: "recruitment_applications" },
    ],
    async () => router.refresh(),
  );
  return null;
}

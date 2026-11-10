"use client";
import { RequestError } from "@/components/ui/request-error";
export default function DashboardError({ reset }: { reset: () => void }) { return <RequestError onRetry={reset}/>; }

import { NextResponse } from "next/server";
import { validateEnvironment } from "@/lib/env";

export async function GET() {
  let environment = { ok: true, error: null as string | null };

  try {
    validateEnvironment();
  } catch {
    environment = {
      ok: false,
      error: "Service configuration unavailable",
    };
  }

  return NextResponse.json(
    {
      ok: environment.ok,
      service: "comipro-platform",
      time: new Date().toISOString(),
      environment,
    },
    {
      status: environment.ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

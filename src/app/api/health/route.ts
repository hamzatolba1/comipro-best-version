import { NextResponse } from "next/server";
import { validateEnvironment } from "@/lib/env";

export async function GET() {
  let environment = { ok: true, error: null as string | null };

  try {
    validateEnvironment();
  } catch (error) {
    environment = {
      ok: false,
      error: error instanceof Error ? error.message : "Environment validation failed",
    };
  }

  return NextResponse.json({
    ok: true,
    service: "comipro-platform",
    time: new Date().toISOString(),
    environment,
  });
}

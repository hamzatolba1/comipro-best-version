import { z } from "zod";
import {
  loadSettings,
  journeyToken,
  guardRecruitment,
  readJson,
  apiError,
  newJourneyToken,
  hashToken,
  referralCookie,
  recruitmentPublicDatabase,
} from "@/lib/recruitment/server";
import { interests, leadSchema } from "@/lib/recruitment/domain";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "journey");
  if (guard) return guard;
  try {
    const { slug } = z
      .object({ slug: z.string().regex(/^[a-f0-9]{36}$/) })
      .strict()
      .parse(await readJson(request));
    const { settings, configured } = await loadSettings();
    if (!configured || !settings.published) return apiError("configure", 503);
    const supabase = recruitmentPublicDatabase();
    const existing = await journeyToken();
    if (existing) {
      const { data } = await supabase.rpc("recruitment_journey_info", {
        token: existing,
      });
      if (data)
        return NextResponse.json(
          { journey: data },
          { headers: { "Cache-Control": "no-store" } },
        );
    }
    const token = newJourneyToken();
    const { data, error } = await supabase.rpc("recruitment_begin", {
      slug,
      token: hashToken(token),
    });
    if (error) return apiError("failed", 503);
    if (!data) return apiError("unavailable", 404);
    const response = NextResponse.json({
      journey: { interest: null, submitted: false },
    });
    response.cookies.set(referralCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 86400,
    });
    return response;
  } catch (e) {
    return apiError(
      e instanceof Error && e.message === "setup" ? "setup" : "invalid",
    );
  }
}
export async function PATCH(request: Request) {
  const guard = await guardRecruitment(request, "interest");
  if (guard) return guard;
  try {
    const { interest } = z
      .object({ interest: z.enum(interests) })
      .strict()
      .parse(await readJson(request));
    const token = await journeyToken();
    if (!token) return apiError("expired", 410);
    const supabase = recruitmentPublicDatabase();
    const { error } = await supabase.rpc("recruitment_choose", {
      token,
      choice: interest,
    });
    if (error) return apiError("expired", 410);
    const { data } = await supabase.rpc("recruitment_journey_info", { token });
    return data?.interest
      ? Response.json({ journey: data })
      : apiError("expired", 410);
  } catch (e) {
    return apiError(
      e instanceof Error && e.message === "setup" ? "setup" : "invalid",
    );
  }
}
export async function PUT(request: Request) {
  const guard = await guardRecruitment(request, "submit", 5);
  if (guard) return guard;
  try {
    const payload = leadSchema.parse(await readJson(request));
    const token = await journeyToken();
    if (!token) return apiError("expired", 410);
    const supabase = recruitmentPublicDatabase();
    const { data, error } = await supabase.rpc("recruitment_submit", {
      token,
      payload,
    });
    if (error)
      return apiError(
        error.message.includes("expired") ? "expired" : "failed",
        400,
      );
    return Response.json({ ok: true, reference: data });
  } catch (e) {
    return apiError(
      e instanceof Error && e.message === "setup" ? "setup" : "invalid",
    );
  }
}

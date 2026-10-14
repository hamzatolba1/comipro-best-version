import {
  guardRecruitment,
  recruitmentSession,
  apiError,
} from "@/lib/recruitment/server";
import { sendRecruitmentAccountEmails } from "@/lib/recruitment/email";
export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "email", 3);
  if (guard) return guard;
  const session = await recruitmentSession(true);
  if (session.error) return apiError(session.error, session.status);
  try {
    return Response.json(await sendRecruitmentAccountEmails());
  } catch (e) {
    return apiError(
      e instanceof Error && e.message === "setup" ? "setup" : "failed",
      503,
    );
  }
}

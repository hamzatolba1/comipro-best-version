import { loadOwnMembership } from "@/lib/recruitment/membership-server";
import { portalReply } from "@/lib/opportunities/server";

export async function GET(request: Request) {
  if (new URL(request.url).search) return portalReply({ error: "invalid" }, 400);
  try {
    const state = await loadOwnMembership();
    return portalReply(state, state.error === "unavailable" ? 503 : state.error === "blocked" ? 403 : 200);
  } catch { return portalReply({ authenticated: false, email: null, membership: null, error: "unavailable" }, 503); }
}

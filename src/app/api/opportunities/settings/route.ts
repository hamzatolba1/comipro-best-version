import { z } from "zod";
import { portalConfigurationSchema } from "@/lib/opportunities/domain";
import { loadPortal, requireCapability, portalReply, portalDatabaseError, portalRequestError } from "@/lib/opportunities/server";
import { guardRecruitment, readJson } from "@/lib/recruitment/server";

export async function GET() {
  const { config, configured, revision } = await loadPortal();
  return portalReply({ config, configured, revision }, configured ? 200 : 503);
}
export async function PATCH(request: Request) {
  const denied = await guardRecruitment(request, "portal-settings", 20);
  if (denied) return denied;
  const session = await requireCapability("portal.settings.manage");
  if (session.error) return portalReply({ error: session.error }, session.status);
  try {
    const { config, expected } = z.object({ config: portalConfigurationSchema, expected: z.iso.datetime({ offset: true }) }).strict().parse(await readJson(request));
    const { error } = await session.supabase.rpc("save_portal_configuration", { expected, cfg: config });
    return error ? portalDatabaseError(error) : portalReply({ ok: true });
  } catch (error) { return portalRequestError(error); }
}

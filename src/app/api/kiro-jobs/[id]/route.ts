import { toSafeError } from "@/lib/errors";
import { assertUuid } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { getKiroJob } from "@/modules/desktop-device/service.server";
import { getAuthContext } from "@/modules/identity/auth.server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** Current state of a Kiro job for the live job view. Row-level security limits it to the owner. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = crypto.randomUUID();
  try {
    const context = await getAuthContext();
    if (context === null) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Sign in again.", requestId } }, { status: 401, headers: NO_STORE });
    const job = await getKiroJob(assertUuid((await params).id, "job"));
    return Response.json(job, { headers: NO_STORE });
  } catch (error) {
    logger.warn("kiro job read failed", { requestId, error });
    const { status, body } = toSafeError(error, requestId);
    return Response.json(body, { status, headers: NO_STORE });
  }
}

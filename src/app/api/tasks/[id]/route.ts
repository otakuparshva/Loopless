import { toSafeError } from "@/lib/errors";
import { assertUuid } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { getAuthContext } from "@/modules/identity/auth.server";
import { getTaskDetail } from "@/modules/task/service.server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** Current task state for the live task view. Row-level security limits it to the user's tenant. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = crypto.randomUUID();
  try {
    const context = await getAuthContext();
    if (context === null) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Sign in again.", requestId } }, { status: 401, headers: NO_STORE });
    const detail = await getTaskDetail(assertUuid((await params).id, "task"));
    return Response.json(detail, { headers: NO_STORE });
  } catch (error) {
    logger.warn("task read failed", { requestId, error });
    const { status, body } = toSafeError(error, requestId);
    return Response.json(body, { status, headers: NO_STORE });
  }
}

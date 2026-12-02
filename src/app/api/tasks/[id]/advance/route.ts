import { toSafeError } from "@/lib/errors";
import { assertSameOrigin, assertUuid } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { getAuthContext } from "@/modules/identity/auth.server";
import { advanceTask } from "@/modules/task/service.server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const NO_STORE = { "Cache-Control": "no-store" };

/** Run the next steps of an approved task. Every call re-checks access, approval and STOP. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = crypto.randomUUID();
  try {
    assertSameOrigin(request);
    const context = await getAuthContext();
    if (context === null) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Sign in again.", requestId } }, { status: 401, headers: NO_STORE });
    const outcome = await advanceTask(context, assertUuid((await params).id, "task"));
    return Response.json({ outcome }, { headers: NO_STORE });
  } catch (error) {
    logger.warn("task advance failed", { requestId, error });
    const { status, body } = toSafeError(error, requestId);
    return Response.json(body, { status, headers: NO_STORE });
  }
}

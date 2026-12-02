import { toSafeError } from "@/lib/errors";
import { getHealthReport } from "@/lib/health.server";
import { logger } from "@/lib/logging.server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(): Promise<Response> {
  const requestId = crypto.randomUUID();
  try {
    const report = await getHealthReport();
    if (report.status !== "ok") {
      logger.warn("health check degraded", { requestId, checks: report.checks });
    }
    return Response.json(report, {
      status: report.status === "ok" ? 200 : 503,
      headers: NO_STORE,
    });
  } catch (error) {
    logger.error("health check failed unexpectedly", { requestId, error });
    const { status, body } = toSafeError(error, requestId);
    return Response.json(body, { status, headers: NO_STORE });
  }
}

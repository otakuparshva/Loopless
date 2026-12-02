import { AppError } from "@/lib/errors";
import { assertUuid } from "@/lib/guards.server";
import { parseJobReport } from "@/modules/desktop-device/core";
import { authenticateDevice, reportJob } from "@/modules/desktop-device/service.server";
import { NO_STORE, fail, readJson } from "../../http";

export const dynamic = "force-dynamic";

/** Progress, output and the final result of a job, sent by the computer running it. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const device = await authenticateDevice(request);
    const jobId = assertUuid((await params).id, "job");
    const report = parseJobReport(await readJson(request));
    if (report === null) throw new AppError("BAD_REQUEST", "The job report is not valid.");
    const result = await reportJob(device, jobId, report);
    return Response.json(result, { headers: NO_STORE });
  } catch (error) {
    return fail(error, "report");
  }
}

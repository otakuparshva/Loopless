import { AppError } from "@/lib/errors";
import { parseHeartbeat } from "@/modules/desktop-device/core";
import { authenticateDevice, recordHeartbeat } from "@/modules/desktop-device/service.server";
import { NO_STORE, fail, readJson } from "../http";

export const dynamic = "force-dynamic";

/** The companion reports that it is running and whether Kiro CLI is usable. */
export async function POST(request: Request) {
  try {
    const device = await authenticateDevice(request);
    const status = parseHeartbeat(await readJson(request));
    if (status === null) throw new AppError("BAD_REQUEST", "The status report is not valid.");
    await recordHeartbeat(device, status);
    return Response.json({ ok: true, serverTime: new Date().toISOString() }, { headers: NO_STORE });
  } catch (error) {
    return fail(error, "heartbeat");
  }
}

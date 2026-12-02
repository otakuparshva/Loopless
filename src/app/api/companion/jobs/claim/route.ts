import { authenticateDevice, claimJob } from "@/modules/desktop-device/service.server";
import { NO_STORE, fail } from "../../http";

export const dynamic = "force-dynamic";

/** Give this computer the oldest waiting Kiro job of its owner, if there is one. */
export async function POST(request: Request) {
  try {
    const device = await authenticateDevice(request);
    const job = await claimJob(device);
    return Response.json({ job }, { headers: NO_STORE });
  } catch (error) {
    return fail(error, "claim");
  }
}

import { AppError } from "@/lib/errors";
import { pairDevice } from "@/modules/desktop-device/service.server";
import { NO_STORE, clientKey, fail, readJson } from "../http";

export const dynamic = "force-dynamic";

/** Exchange a one-time connection code, shown in Loopless, for a device token. */
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== null) throw new AppError("FORBIDDEN", "This request was refused.");
    const body = (await readJson(request)) as { code?: unknown; name?: unknown; companionVersion?: unknown };
    const result = await pairDevice({ code: body.code, name: body.name, companionVersion: body.companionVersion, clientKey: clientKey(request) });
    return Response.json(result, { headers: NO_STORE });
  } catch (error) {
    return fail(error, "pair");
  }
}

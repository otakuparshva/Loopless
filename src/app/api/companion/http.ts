import { AppError, toSafeError } from "@/lib/errors";
import { logger } from "@/lib/logging.server";

export const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 64 * 1024;

/** Read a small JSON body. Companion requests are never large. */
export async function readJson(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new AppError("BAD_REQUEST", "Send JSON.");
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new AppError("BAD_REQUEST", "The request is too large.");
  try {
    return text === "" ? {} : (JSON.parse(text) as unknown);
  } catch {
    throw new AppError("BAD_REQUEST", "The request is not valid JSON.");
  }
}

export function clientKey(request: Request): string {
  const value = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "").trim();
  return value === "" ? "unknown" : value.slice(0, 64);
}

export function fail(error: unknown, what: string): Response {
  const requestId = crypto.randomUUID();
  if (!(error instanceof AppError)) logger.error(`companion ${what} failed`, { requestId, error });
  const { status, body } = toSafeError(error, requestId);
  return Response.json(body, { status, headers: NO_STORE });
}

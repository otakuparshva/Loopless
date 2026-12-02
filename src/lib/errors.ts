// Application error types and the safe, client-facing error body.
// Kept free of framework imports so it can be unit tested directly.

export type ErrorCode =
  | "CONFIG_INVALID"
  | "DATABASE_UNAVAILABLE"
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  /** Message that is safe to show to a client. Never put secrets or internals here. */
  readonly safeMessage: string;

  constructor(
    code: ErrorCode,
    safeMessage: string,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(safeMessage, { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.status = options.status ?? defaultStatus(code);
    this.safeMessage = safeMessage;
  }
}

function defaultStatus(code: ErrorCode): number {
  switch (code) {
    case "BAD_REQUEST":
      return 400;
    case "UNAUTHENTICATED":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "CONFLICT":
      return 409;
    case "RATE_LIMITED":
      return 429;
    case "CONFIG_INVALID":
    case "DATABASE_UNAVAILABLE":
      return 503;
    case "INTERNAL":
      return 500;
  }
}

export type ErrorBody = {
  error: { code: ErrorCode; message: string; requestId: string };
};

/**
 * Convert any thrown value into a status and a body that is safe to return.
 * Unknown errors are reduced to a generic message so internals never reach the client.
 */
export function toSafeError(
  error: unknown,
  requestId: string,
): { status: number; body: ErrorBody } {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: { error: { code: error.code, message: error.safeMessage, requestId } },
    };
  }
  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL",
        message: "Something went wrong. Please try again.",
        requestId,
      },
    },
  };
}

/** Result type returned by server actions to the UI. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export function actionError(error: unknown): { ok: false; message: string } {
  if (error instanceof AppError) return { ok: false, message: error.safeMessage };
  return { ok: false, message: "Something went wrong. Please try again." };
}

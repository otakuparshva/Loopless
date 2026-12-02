// Application error types and the safe, client-facing error body.
// Kept free of framework imports so it can be unit tested directly.

export type ErrorCode =
  | "CONFIG_INVALID"
  | "DATABASE_UNAVAILABLE"
  | "BAD_REQUEST"
  | "NOT_FOUND"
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
    case "NOT_FOUND":
      return 404;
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

import "server-only";

import { AppError } from "./errors.ts";
import {
  describeIssues,
  parseServerEnv,
  type ConfigResult,
  type ServerConfig,
} from "./env-schema.ts";

let cached: ServerConfig | undefined;

/** Validate the current environment without throwing. Failures are not cached. */
export function loadServerConfig(): ConfigResult {
  if (cached !== undefined) {
    return { ok: true, config: cached };
  }
  const result = parseServerEnv(process.env);
  if (result.ok) {
    cached = result.config;
  }
  return result;
}

/** Return validated configuration or throw an error that names variables, never values. */
export function getServerConfig(): ServerConfig {
  const result = loadServerConfig();
  if (!result.ok) {
    throw new AppError(
      "CONFIG_INVALID",
      "The service is not configured correctly.",
      { cause: new Error(describeIssues(result.issues)) },
    );
  }
  return result.config;
}

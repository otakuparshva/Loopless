import "server-only";

import { parseLogLevel } from "./env-schema.ts";
import { createLogger } from "./logger.ts";

// Reads LOG_LEVEL leniently so logging still works when other configuration is invalid.
export const logger = createLogger(parseLogLevel(process.env.LOG_LEVEL));

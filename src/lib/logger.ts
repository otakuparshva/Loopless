// Structured JSON logger with secret redaction. Free of framework imports for testing.
// This is the only module allowed to write to the console (see eslint.config.mjs).

import type { LogLevel } from "./env-schema.ts";

export type LogFields = Record<string, unknown>;

export type LogRecord = {
  time: string;
  level: LogLevel;
  message: string;
} & LogFields;

export type LogSink = (line: string, level: LogLevel) => void;

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const SENSITIVE_KEY =
  /pass(word|wd)?|secret|token|api[-_]?key|authorization|cookie|service[-_]?role|jwt|credential|private[-_]?key/i;

const REDACTED = "[REDACTED]";
const MAX_DEPTH = 5;

/** Return a copy of the value with sensitive keys replaced. Never mutates the input. */
export function redact(value: unknown, depth = 0): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (depth >= MAX_DEPTH) {
    return "[TRUNCATED]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1));
  }
  if (value !== null && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(child, depth + 1);
    }
    return output;
  }
  return value;
}

export type Logger = {
  debug: (message: string, fields?: LogFields) => void;
  info: (message: string, fields?: LogFields) => void;
  warn: (message: string, fields?: LogFields) => void;
  error: (message: string, fields?: LogFields) => void;
  child: (fields: LogFields) => Logger;
};

const consoleSink: LogSink = (line, level) => {
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
};

export function createLogger(
  minLevel: LogLevel,
  sink: LogSink = consoleSink,
  baseFields: LogFields = {},
): Logger {
  const write = (level: LogLevel, message: string, fields: LogFields = {}) => {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) {
      return;
    }
    const safeFields = redact({ ...baseFields, ...fields }) as LogFields;
    const record: LogRecord = {
      ...safeFields,
      time: new Date().toISOString(),
      level,
      message,
    };
    sink(JSON.stringify(record), level);
  };

  return {
    debug: (message, fields) => write("debug", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
    error: (message, fields) => write("error", message, fields),
    child: (fields) => createLogger(minLevel, sink, { ...baseFields, ...fields }),
  };
}

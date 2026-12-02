// Pure environment validation. No framework imports, so it can be unit tested.
// Validation issues name the variable and the problem only. They never contain values.

export type AppEnvironment = "development" | "test" | "staging" | "production";
export type LogLevel = "debug" | "info" | "warn" | "error";

export type ServerConfig = {
  appEnv: AppEnvironment;
  logLevel: LogLevel;
  supabaseUrl: string;
  /** Server-only. Bypasses row-level security. Never send to the browser. */
  supabaseServiceRoleKey: string;
};

export type ConfigIssue = { variable: string; problem: string };

export type ConfigResult =
  | { ok: true; config: ServerConfig }
  | { ok: false; issues: ConfigIssue[] };

export type EnvSource = Record<string, string | undefined>;

const APP_ENVIRONMENTS: readonly AppEnvironment[] = [
  "development",
  "test",
  "staging",
  "production",
];
const LOG_LEVELS: readonly LogLevel[] = ["debug", "info", "warn", "error"];

export function parseLogLevel(value: string | undefined): LogLevel {
  return LOG_LEVELS.find((level) => level === value) ?? "info";
}

function present(value: string | undefined): value is string {
  return value !== undefined && value.trim() !== "";
}

export function parseServerEnv(source: EnvSource): ConfigResult {
  const issues: ConfigIssue[] = [];

  const rawAppEnv = source.APP_ENV;
  let appEnv: AppEnvironment = "development";
  if (!present(rawAppEnv)) {
    issues.push({ variable: "APP_ENV", problem: "is required" });
  } else {
    const match = APP_ENVIRONMENTS.find((env) => env === rawAppEnv);
    if (match === undefined) {
      issues.push({
        variable: "APP_ENV",
        problem: `must be one of: ${APP_ENVIRONMENTS.join(", ")}`,
      });
    } else {
      appEnv = match;
    }
  }

  const rawLogLevel = source.LOG_LEVEL;
  if (present(rawLogLevel) && !LOG_LEVELS.some((level) => level === rawLogLevel)) {
    issues.push({
      variable: "LOG_LEVEL",
      problem: `must be one of: ${LOG_LEVELS.join(", ")}`,
    });
  }

  const supabaseUrl = source.NEXT_PUBLIC_SUPABASE_URL;
  if (!present(supabaseUrl)) {
    issues.push({ variable: "NEXT_PUBLIC_SUPABASE_URL", problem: "is required" });
  } else {
    const urlProblem = checkSupabaseUrl(supabaseUrl, appEnv);
    if (urlProblem !== null) {
      issues.push({ variable: "NEXT_PUBLIC_SUPABASE_URL", problem: urlProblem });
    }
  }

  const serviceRoleKey = source.SUPABASE_SERVICE_ROLE_KEY;
  if (!present(serviceRoleKey)) {
    issues.push({ variable: "SUPABASE_SERVICE_ROLE_KEY", problem: "is required" });
  }

  // A privileged key must never be given a NEXT_PUBLIC_ name, because Next.js
  // would then inline it into the browser bundle.
  for (const name of Object.keys(source)) {
    if (name.startsWith("NEXT_PUBLIC_") && /service[_-]?role|secret/i.test(name)) {
      issues.push({
        variable: name,
        problem: "must not use the NEXT_PUBLIC_ prefix because it would be exposed to the browser",
      });
    }
  }

  if (issues.length > 0 || !present(supabaseUrl) || !present(serviceRoleKey)) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    config: {
      appEnv,
      logLevel: parseLogLevel(rawLogLevel),
      supabaseUrl: supabaseUrl.trim(),
      supabaseServiceRoleKey: serviceRoleKey.trim(),
    },
  };
}

function checkSupabaseUrl(value: string, appEnv: AppEnvironment): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return "must be a valid URL";
  }
  if (url.protocol === "https:") {
    return null;
  }
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol === "http:" && isLocal && (appEnv === "development" || appEnv === "test")) {
    return null;
  }
  return "must use https (http is allowed only for localhost in development or test)";
}

/** Human-readable summary that is safe to log or show: variable names only. */
export function describeIssues(issues: ConfigIssue[]): string {
  return issues.map((issue) => `${issue.variable} ${issue.problem}`).join("; ");
}

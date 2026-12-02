// Pure environment validation. No framework imports, so it can be unit tested.
// Validation issues name the variable and the problem only. They never contain values.

export type AppEnvironment = "development" | "test" | "staging" | "production";
export type LogLevel = "debug" | "info" | "warn" | "error";

export type ServerConfig = {
  appEnv: AppEnvironment;
  logLevel: LogLevel;
  supabaseUrl: string;
  /** Public by design. Row-level security applies to requests made with it. */
  supabaseAnonKey: string;
  /** Server-only. Bypasses row-level security. Never send to the browser. */
  supabaseServiceRoleKey: string;
  /** Origin used in email links. Null only in development and test. */
  appUrl: string | null;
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

/**
 * Accept the variable names set by the Vercel Supabase integration and by Vercel itself,
 * so a connected project works without renaming anything. Explicit Loopless names win.
 * VERCEL_ENV and VERCEL_PROJECT_PRODUCTION_URL are set by the platform, not by requests.
 */
export function withPlatformDefaults(source: EnvSource): EnvSource {
  const vercelEnv = source.VERCEL_ENV;
  const appEnvFromVercel = vercelEnv === "production" ? "production" : vercelEnv === "preview" ? "staging" : vercelEnv === "development" ? "development" : undefined;
  const productionHost = source.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const previewHost = source.VERCEL_URL?.trim();
  const host = vercelEnv === "production" ? productionHost : previewHost || productionHost;
  const publicKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const privileged = source.SUPABASE_SERVICE_ROLE_KEY?.trim() || source.SUPABASE_SECRET_KEY;
  return {
    ...source,
    APP_ENV: source.APP_ENV?.trim() || appEnvFromVercel,
    APP_URL: source.APP_URL?.trim() || (host ? `https://${host}` : undefined),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: publicKey,
    SUPABASE_SERVICE_ROLE_KEY: privileged,
  };
}

export function parseServerEnv(rawSource: EnvSource): ConfigResult {
  const source = withPlatformDefaults(rawSource);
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

  const anonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!present(anonKey)) {
    issues.push({ variable: "NEXT_PUBLIC_SUPABASE_ANON_KEY", problem: "is required" });
  }

  const serviceRoleKey = source.SUPABASE_SERVICE_ROLE_KEY;
  if (!present(serviceRoleKey)) {
    issues.push({ variable: "SUPABASE_SERVICE_ROLE_KEY", problem: "is required" });
  } else if (present(anonKey) && serviceRoleKey.trim() === anonKey.trim()) {
    issues.push({
      variable: "SUPABASE_SERVICE_ROLE_KEY",
      problem: "must not be the same as the public anon key",
    });
  }

  // A privileged key must never be given a NEXT_PUBLIC_ name, because Next.js
  // would then inline it into the browser bundle.
  // Public address of the site, used in email links. Required outside development so that
  // links are never built from request headers an attacker can influence.
  const rawAppUrl = source.APP_URL;
  let appUrl: string | null = null;
  if (present(rawAppUrl)) {
    try {
      const parsed = new URL(rawAppUrl.trim());
      const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && local)) {
        issues.push({ variable: "APP_URL", problem: "must use https" });
      } else {
        appUrl = parsed.origin;
      }
    } catch {
      issues.push({ variable: "APP_URL", problem: "must be a valid URL" });
    }
  } else if (appEnv === "staging" || appEnv === "production") {
    issues.push({ variable: "APP_URL", problem: "is required in staging and production" });
  }

  for (const name of Object.keys(source)) {
    if (name.startsWith("NEXT_PUBLIC_") && /service[_-]?role|secret/i.test(name)) {
      issues.push({
        variable: name,
        problem: "must not use the NEXT_PUBLIC_ prefix because it would be exposed to the browser",
      });
    }
  }

  if (issues.length > 0 || !present(supabaseUrl) || !present(anonKey) || !present(serviceRoleKey)) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    config: {
      appEnv,
      logLevel: parseLogLevel(rawLogLevel),
      supabaseUrl: supabaseUrl.trim(),
      supabaseAnonKey: anonKey.trim(),
      supabaseServiceRoleKey: serviceRoleKey.trim(),
      appUrl,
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

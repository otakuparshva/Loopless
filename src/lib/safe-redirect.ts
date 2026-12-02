// Redirect targets taken from URLs must stay on this site (security.md section 6.3).

const BASE = "https://loopless.invalid";

/**
 * Return a same-site path for a user-supplied redirect target, or the fallback.
 * The value is parsed the way a browser would, so tricks such as "//evil.com",
 * "/\evil.com" or "/<tab>/evil.com" cannot escape to another origin.
 */
export function safeRelativePath(value: string | null | undefined, fallback: string): string {
  if (value === null || value === undefined || value === "") return fallback;
  // Control characters and backslashes have no place in a legitimate path here.
  if (/[\u0000-\u001f\u007f\\]/.test(value) || !value.startsWith("/")) return fallback;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE) return fallback;
  return `${url.pathname}${url.search}`;
}

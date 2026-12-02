// Pattern-based secret detection used by check-secrets.mjs and its tests.
// This is a safety net, not a replacement for GitHub secret scanning or review.

export const SECRET_PATTERNS = [
  { name: "private key block", regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY(?: BLOCK)?-----/ },
  { name: "JSON Web Token", regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { name: "Supabase secret key", regex: /\bsb_secret_[A-Za-z0-9_-]{16,}/ },
  { name: "AWS access key id", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", regex: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
  { name: "API key (sk- prefix)", regex: /\bsk-[A-Za-z0-9_-]{20,}/ },
  {
    name: "assigned secret value",
    regex: /(?:SERVICE_ROLE_KEY|SECRET_KEY|API_KEY|PRIVATE_KEY|PASSWORD)\s*[:=]\s*["']?(?!your-)[A-Za-z0-9_\-./+]{20,}/,
  },
];

/**
 * Scan text and return findings as { line, name }. Matched values are never returned,
 * so the scanner's own output cannot leak a secret.
 */
export function scanText(text) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.regex.test(line)) {
        findings.push({ line: index + 1, name: pattern.name });
      }
    }
  });
  return findings;
}

/** An env file other than the example must never be tracked or about to be committed. */
export function isForbiddenEnvFile(path) {
  const base = path.split("/").pop() ?? path;
  return /^\.env(\..+)?$/.test(base) && base !== ".env.example";
}

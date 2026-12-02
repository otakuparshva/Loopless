// Desktop companion core rules (Phase 9, decisions D-053 to D-057).
// Pure functions only, so they can be unit tested without a database. Server-only:
// uses node:crypto. Browser code imports ./status instead.

import { createHash, randomBytes, randomInt } from "node:crypto";

/** A pairing code is valid for this long. */
export const PAIRING_TTL_MS = 10 * 60_000;
export const MAX_ACTIVE_DEVICES = 5;

// No 0/O, 1/I/L: the code is read from one screen and typed on another.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function generatePairingCode(): string {
  let code = "";
  for (let index = 0; index < CODE_LENGTH; index += 1) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** Accepts "abcd-efgh", "ABCD EFGH" and similar. Returns null when it cannot be a code. */
export function normalizePairingCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== CODE_LENGTH) return null;
  for (const char of code) if (!CODE_ALPHABET.includes(char)) return null;
  return code;
}

export function formatPairingCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Device tokens carry 256 random bits, so a fast hash is appropriate for storage. */
export function generateDeviceToken(): string {
  return `lpc_${randomBytes(32).toString("base64url")}`;
}

export function hashSecret(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

const TOKEN_PATTERN = /^lpc_[A-Za-z0-9_-]{43}$/;

export function parseBearerToken(header: string | null): string | null {
  if (header === null) return null;
  const match = /^Bearer\s+(\S+)$/.exec(header.trim());
  const token = match?.[1];
  return token !== undefined && TOKEN_PATTERN.test(token) ? token : null;
}

export * from "./status.ts";

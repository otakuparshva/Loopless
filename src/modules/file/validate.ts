// Upload validation (architecture.md section 12, security.md section 10).
// Files are checked by content, not only by name. Only text formats with a working
// agent are accepted. PDF, images and audio are rejected until they can be processed.

import { parseCsv } from "../agent-registry/capabilities/csv.ts";
import type { FileKind } from "../agent-registry/capabilities/types.ts";

/** Below Vercel's 4.5 MB request body limit. A provisional value: U-012 is still TBD. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

const EXTENSIONS: Record<string, FileKind> = {
  csv: "csv",
  txt: "txt",
  md: "md",
  markdown: "md",
  json: "json",
};

export type ValidatedFile = { kind: FileKind; name: string; text: string };
export type ValidationResult = { ok: true; file: ValidatedFile } | { ok: false; reason: string };

export function sanitiseFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  // Remove control characters and characters that are unsafe in storage paths or headers.
  const cleaned = base.replace(/[\u0000-\u001f\u007f"<>|*?:]/g, "").trim();
  return (cleaned || "file").slice(0, 255);
}

export function validateUpload(rawName: string, bytes: Uint8Array): ValidationResult {
  const name = sanitiseFileName(rawName);
  if (bytes.byteLength === 0) return { ok: false, reason: `${name} is empty.` };
  if (bytes.byteLength > MAX_FILE_BYTES) {
    return { ok: false, reason: `${name} is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB.` };
  }

  const extension = name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";
  const kind = EXTENSIONS[extension];
  if (kind === undefined) {
    return {
      ok: false,
      reason: `${name} is not a supported file type. Loopless can currently read CSV, TXT, Markdown and JSON files.`,
    };
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: `${name} is not a readable text file (it must use UTF-8 encoding).` };
  }
  if (text.includes("\u0000")) {
    return { ok: false, reason: `${name} contains binary data and is not a text file.` };
  }

  if (kind === "json") {
    try {
      JSON.parse(text.replace(/^\uFEFF/, ""));
    } catch {
      return { ok: false, reason: `${name} is not valid JSON.` };
    }
  }
  if (kind === "csv") {
    try {
      parseCsv(text);
    } catch (error) {
      return { ok: false, reason: `${name} could not be read as CSV: ${error instanceof Error ? error.message : "unknown problem"}` };
    }
  }

  return { ok: true, file: { kind, name, text } };
}

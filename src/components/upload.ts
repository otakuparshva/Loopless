"use client";

import type { FileRow } from "@/modules/file/service.server";
import { uploadFilesAction } from "../app/(app)/actions";

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Upload files one request at a time so each request stays within the server's size limit.
 * Never throws: every problem is returned as a message for the user.
 */
export async function uploadEach(files: File[]): Promise<{ uploaded: FileRow[]; problems: string[] }> {
  const uploaded: FileRow[] = [];
  const problems: string[] = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      problems.push(`${file.name} is larger than 4 MB.`);
      continue;
    }
    const form = new FormData();
    form.append("files", file);
    try {
      const result = await uploadFilesAction(form);
      if (!result.ok) {
        problems.push(`${file.name}: ${result.message}`);
        continue;
      }
      uploaded.push(...result.data.uploaded);
      problems.push(...result.data.problems);
    } catch {
      problems.push(`${file.name} could not be uploaded. Check your connection and try again.`);
    }
  }
  return { uploaded, problems };
}

export function describeUpload(result: { uploaded: FileRow[]; problems: string[] }, attached: boolean): { ok: boolean; message: string } {
  const parts: string[] = [];
  if (result.uploaded.length > 0) parts.push(`${result.uploaded.length} file(s) uploaded${attached ? " and attached" : ""}.`);
  parts.push(...result.problems);
  return { ok: result.problems.length === 0, message: parts.join(" ") || "No files were chosen." };
}

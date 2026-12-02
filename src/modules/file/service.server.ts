import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/guards.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import { recordAudit } from "@/modules/audit/audit.server";
import type { AuthContext } from "@/modules/identity/auth.server";
import { validateUpload } from "./validate";

export type FileRow = { id: string; original_name: string; kind: "csv" | "txt" | "md" | "json"; size_bytes: number; created_at: string };

export async function listFiles(): Promise<FileRow[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("files")
    .select("id, original_name, kind, size_bytes, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load your files.");
  return (data ?? []) as FileRow[];
}

/** Validate by content, then store privately under the user's tenant. */
export async function uploadFile(context: AuthContext, file: File): Promise<FileRow> {
  await enforceRateLimit(`file-upload:${context.userId}`, 3600, 60);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = validateUpload(file.name, bytes);
  if (!result.ok) throw new AppError("BAD_REQUEST", result.reason);

  const admin = createAdminClient();
  // Random object name: the original name never becomes part of the storage path.
  const storagePath = `${context.tenantId}/${randomUUID()}`;
  const { error: uploadError } = await admin.storage
    .from("user-files")
    .upload(storagePath, bytes, { contentType: "text/plain; charset=utf-8", upsert: false });
  if (uploadError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not store the file. Try again.");

  const { data, error } = await admin
    .from("files")
    .insert({
      tenant_id: context.tenantId,
      uploaded_by: context.userId,
      storage_path: storagePath,
      original_name: result.file.name,
      kind: result.file.kind,
      size_bytes: bytes.byteLength,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    })
    .select("id, original_name, kind, size_bytes, created_at")
    .single();
  if (error || data === null) {
    await admin.storage.from("user-files").remove([storagePath]);
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the file record.");
  }

  await recordAudit({ action: "file.uploaded", actorUserId: context.userId, tenantId: context.tenantId, targetType: "file", targetId: data.id as string, metadata: { kind: result.file.kind, size: bytes.byteLength } });
  return data as FileRow;
}

export async function deleteFile(context: AuthContext, fileId: string): Promise<void> {
  // Confirm access with the user's own session first.
  const supabase = await createUserClient();
  const { data: row } = await supabase.from("files").select("id, tenant_id").eq("id", fileId).maybeSingle();
  if (row === null) throw new AppError("NOT_FOUND", "That file was not found.");

  const admin = createAdminClient();
  const { data: stored } = await admin.from("files").select("storage_path").eq("id", fileId).single();
  const { error } = await admin.from("files").update({ deleted_at: new Date().toISOString() }).eq("id", fileId).is("deleted_at", null);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not delete the file.");
  if (stored?.storage_path) await admin.storage.from("user-files").remove([stored.storage_path as string]);
  await recordAudit({ action: "file.deleted", actorUserId: context.userId, tenantId: row.tenant_id as string, targetType: "file", targetId: fileId });
}

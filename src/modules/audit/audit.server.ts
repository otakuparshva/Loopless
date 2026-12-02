import "server-only";

import { logger } from "@/lib/logging.server";
import { redact } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin.server";

export type AuditEntry = {
  action: string;
  actorUserId: string | null;
  tenantId: string | null;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Record a security or business-relevant event. Metadata is redacted before storage.
 * A failure to write is logged and does not undo the action that already happened.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  const { error } = await createAdminClient()
    .from("audit_events")
    .insert({
      action: entry.action,
      actor_user_id: entry.actorUserId,
      tenant_id: entry.tenantId,
      target_type: entry.targetType ?? null,
      target_id: entry.targetId ?? null,
      metadata: redact(entry.metadata ?? {}),
    });
  if (error) logger.error("audit write failed", { action: entry.action, code: error.code });
}

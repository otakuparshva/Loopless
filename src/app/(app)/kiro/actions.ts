"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

import { AppError, actionError } from "@/lib/errors";
import { assertUuid, textField } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { formatPairingCode } from "@/modules/desktop-device/core";
import { createKiroJob, createPairingCode, revokeDevice, stopKiroJob } from "@/modules/desktop-device/service.server";
import { requireAuth } from "@/modules/identity/auth.server";

export type PairingState = { ok: boolean; message?: string; code?: string; expiresAt?: string } | null;
export type JobFormState = { ok: boolean; message?: string } | null;

function fail(error: unknown): { ok: false; message: string } {
  unstable_rethrow(error);
  if (!(error instanceof AppError)) logger.error("kiro action failed", { error });
  return actionError(error);
}

export async function createPairingCodeAction(): Promise<PairingState> {
  try {
    const context = await requireAuth();
    const { code, expiresAt } = await createPairingCode(context);
    return { ok: true, code: formatPairingCode(code), expiresAt };
  } catch (error) {
    return fail(error);
  }
}

export async function revokeDeviceAction(form: FormData): Promise<void> {
  const context = await requireAuth();
  await revokeDevice(context, assertUuid(form.get("deviceId"), "computer"));
  revalidatePath("/kiro");
}

export async function createKiroJobAction(_prev: JobFormState, form: FormData): Promise<JobFormState> {
  let jobId: string;
  try {
    const context = await requireAuth();
    // The New Task box sends "request"; the Local Kiro page sends "prompt".
    const prompt = textField(form, form.has("prompt") ? "prompt" : "request", { min: 1, max: 4000, label: "The instructions for Kiro" });
    const titleInput = textField(form, "title", { max: 120, label: "The title" });
    const title = titleInput || prompt.replace(/\s+/g, " ").slice(0, 80);
    const fileIds = form.getAll("fileId").map((value) => assertUuid(value, "file"));
    if (fileIds.length > 10) throw new AppError("BAD_REQUEST", "Choose at most 10 files.");
    const allowEdits = form.get("allowEdits") === "on";
    jobId = await createKiroJob(context, { title, prompt, fileIds, allowEdits });
  } catch (error) {
    return fail(error);
  }
  revalidatePath("/kiro");
  redirect(`/kiro/jobs/${jobId}`);
}

export async function stopKiroJobAction(jobId: string): Promise<{ ok: boolean; message?: string }> {
  try {
    const context = await requireAuth();
    await stopKiroJob(context, assertUuid(jobId, "job"));
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

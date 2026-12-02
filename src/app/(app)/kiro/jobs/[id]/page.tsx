import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppError } from "@/lib/errors";
import { UUID_PATTERN } from "@/lib/guards.server";
import { getKiroJob, type KiroJobRow } from "@/modules/desktop-device/service.server";
import { KiroJobView } from "./job-view";

export const metadata: Metadata = { title: "Kiro job" };

async function loadJob(id: string): Promise<KiroJobRow | null> {
  try {
    return await getKiroJob(id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}

export default async function KiroJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const job = await loadJob(id);
  if (job === null) notFound();
  return <KiroJobView initial={job} />;
}

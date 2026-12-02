import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppError } from "@/lib/errors";
import { UUID_PATTERN } from "@/lib/guards.server";
import { getTaskDetail } from "@/modules/task/service.server";
import { TaskView } from "./task-view";

export const metadata: Metadata = { title: "Task" };

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const detail = await getTaskDetail(id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  return <TaskView initial={detail} />;
}

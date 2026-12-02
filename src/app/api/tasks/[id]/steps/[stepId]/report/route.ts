import { toSafeError } from "@/lib/errors";
import { assertUuid } from "@/lib/guards.server";
import { resultToMarkdown } from "@/modules/agent-registry/capabilities/report-markdown";
import { getAuthContext } from "@/modules/identity/auth.server";
import { getTaskDetail } from "@/modules/task/service.server";

export const dynamic = "force-dynamic";

/** Download a step's report as Markdown. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; stepId: string }> }) {
  const requestId = crypto.randomUUID();
  try {
    const context = await getAuthContext();
    if (context === null) return new Response("Sign in again.", { status: 401 });
    const { id, stepId } = await params;
    const detail = await getTaskDetail(assertUuid(id, "task"));
    const step = detail.steps.find((candidate) => candidate.id === assertUuid(stepId, "report"));
    if (step === undefined || step.status !== "succeeded" || step.output === null) {
      return new Response("This report is not available.", { status: 404 });
    }
    const title = `${detail.task.title}, step ${step.position + 1}`;
    return new Response(resultToMarkdown(title, step.output), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="loopless-report-${step.position + 1}.md"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const { status, body } = toSafeError(error, requestId);
    return new Response(body.error.message, { status });
  }
}

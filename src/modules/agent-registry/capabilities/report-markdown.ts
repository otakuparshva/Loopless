import type { CapabilityResult, ReportBlock } from "./types.ts";

/** Escape characters that would change Markdown structure. */
export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_{}[\]<>()#+!|]/g, (char) => `\\${char}`).replace(/\r?\n/g, " ");
}

function block(blockItem: ReportBlock): string {
  switch (blockItem.type) {
    case "heading":
      return `## ${escapeMarkdown(blockItem.text)}`;
    case "paragraph":
      return escapeMarkdown(blockItem.text);
    case "list":
      return blockItem.items.map((item) => `- ${escapeMarkdown(item)}`).join("\n");
    case "table": {
      const head = `| ${blockItem.columns.map(escapeMarkdown).join(" | ")} |`;
      const rule = `| ${blockItem.columns.map(() => "---").join(" | ")} |`;
      const rows = blockItem.rows.map((row) => `| ${row.map(escapeMarkdown).join(" | ")} |`);
      return [head, rule, ...rows].join("\n");
    }
  }
}

export function resultToMarkdown(title: string, result: CapabilityResult): string {
  const parts = [`# ${escapeMarkdown(title)}`, escapeMarkdown(result.summary), ...result.report.map(block)];
  parts.push("## Checks", result.checks.map((check) => `- ${check.passed ? "Passed" : "Did not pass"}: ${escapeMarkdown(check.name)}. ${escapeMarkdown(check.detail)}`).join("\n"));
  if (result.warnings.length > 0) parts.push("## Warnings", result.warnings.map((warning) => `- ${escapeMarkdown(warning)}`).join("\n"));
  return `${parts.join("\n\n")}\n`;
}

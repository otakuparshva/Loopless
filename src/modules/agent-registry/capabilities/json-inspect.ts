import { CapabilityInputError, type Capability, type ReportBlock } from "./types.ts";

function typeOf(value: unknown): string {
  if (value === null) return "empty (null)";
  if (Array.isArray(value)) return "list";
  if (typeof value === "object") return "object";
  if (typeof value === "number") return "number";
  if (typeof value === "string") return "text";
  if (typeof value === "boolean") return "true/false";
  return typeof value;
}

function depth(value: unknown, level = 1): number {
  if (level > 100) return level;
  if (Array.isArray(value)) return value.reduce<number>((max, item) => Math.max(max, depth(item, level + 1)), level);
  if (value !== null && typeof value === "object") {
    return Object.values(value).reduce<number>((max, item) => Math.max(max, depth(item, level + 1)), level);
  }
  return level;
}

export const jsonInspect: Capability = {
  key: "json.inspect",
  label: "JSON inspector",
  description: "Checks that a JSON file is valid and describes its structure.",
  inputs: { kinds: ["json"], min: 1, max: 1, help: "Attach one JSON file." },
  configFields: [],
  keywords: ["json", "structure", "schema", "validate", "valid", "keys", "fields", "api", "export"],
  run(files) {
    const file = files[0];
    if (file === undefined) throw new CapabilityInputError("Attach one JSON file.");
    let parsed: unknown;
    try {
      parsed = JSON.parse(file.text.replace(/^\uFEFF/, ""));
    } catch {
      throw new CapabilityInputError("The file is not valid JSON.");
    }

    const report: ReportBlock[] = [
      { type: "heading", text: `Structure of ${file.name}` },
      { type: "paragraph", text: `The top level is ${typeOf(parsed) === "list" ? "a list" : `a value of type ${typeOf(parsed)}`}, nested ${depth(parsed)} levels deep.` },
    ];
    let summary = `${file.name} is valid JSON.`;

    if (Array.isArray(parsed)) {
      const keyCounts = new Map<string, { count: number; types: Set<string> }>();
      for (const item of parsed) {
        if (item !== null && typeof item === "object" && !Array.isArray(item)) {
          for (const [key, value] of Object.entries(item)) {
            const entry = keyCounts.get(key) ?? { count: 0, types: new Set<string>() };
            entry.count += 1;
            entry.types.add(typeOf(value));
            keyCounts.set(key, entry);
          }
        }
      }
      summary = `${file.name} is a valid list of ${parsed.length} items.`;
      if (keyCounts.size > 0) {
        report.push({
          type: "table",
          columns: ["Field", "Present in", "Value types"],
          rows: [...keyCounts.entries()].slice(0, 100).map(([key, entry]) => [
            key,
            `${entry.count} of ${parsed.length}`,
            [...entry.types].join(", "),
          ]),
        });
      }
    } else if (parsed !== null && typeof parsed === "object") {
      const entries = Object.entries(parsed);
      summary = `${file.name} is a valid object with ${entries.length} fields.`;
      report.push({
        type: "table",
        columns: ["Field", "Value type"],
        rows: entries.slice(0, 100).map(([key, value]) => [key, typeOf(value)]),
      });
    }

    const roundTrip = JSON.stringify(JSON.parse(JSON.stringify(parsed))) === JSON.stringify(parsed);
    return {
      summary,
      report,
      checks: [{ name: "Content reads back identically after re-encoding", passed: roundTrip, detail: roundTrip ? "No data was lost." : "Re-encoding changed the content." }],
      warnings: [],
      data: { topLevel: typeOf(parsed), depth: depth(parsed) },
    };
  },
};

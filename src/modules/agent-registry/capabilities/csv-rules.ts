// "Spreadsheet rules": a building block for new agents. The person creating the agent
// chooses the filters, grouping and calculation; the agent applies exactly those rules.

import { formatNumber, nearlyEqual, parseCsv, parseNumber, preciseSum, type Table } from "./csv.ts";
import { CapabilityInputError, type Capability, type ReportBlock, type VerificationCheck } from "./types.ts";

export const OPERATORS = [
  { value: "eq", label: "is" },
  { value: "ne", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "gt", label: "is more than" },
  { value: "gte", label: "is at least" },
  { value: "lt", label: "is less than" },
  { value: "lte", label: "is at most" },
  { value: "empty", label: "is empty" },
  { value: "notempty", label: "is not empty" },
] as const;

type Operator = (typeof OPERATORS)[number]["value"];
const NUMERIC_OPS = new Set<Operator>(["gt", "gte", "lt", "lte"]);
const NO_VALUE_OPS = new Set<Operator>(["empty", "notempty"]);

export type Condition = { column: string; op: Operator; value: string };

const CALCULATIONS = [
  { value: "count", label: "Count rows" },
  { value: "sum", label: "Total" },
  { value: "average", label: "Average" },
  { value: "min", label: "Lowest" },
  { value: "max", label: "Highest" },
] as const;
type Calculation = (typeof CALCULATIONS)[number]["value"];

const FILTER_KEYS = ["filter1", "filter2", "filter3"] as const;
const COLUMN_KEYS = ["groupBy", "measure"] as const;

/** Parse "column|operator|value". Returns null for an empty setting, a message for a bad one. */
export function parseCondition(raw: string | undefined): Condition | null | string {
  if (raw === undefined || raw.trim() === "") return null;
  const [column = "", op = "", ...rest] = raw.split("|");
  const value = rest.join("|").trim();
  if (column.trim() === "") return "Each filter needs a column name.";
  if (!OPERATORS.some((item) => item.value === op)) return `"${op}" is not a comparison Loopless understands. Column names cannot contain the | character.`;
  const operator = op as Operator;
  if (!NO_VALUE_OPS.has(operator) && value === "") return `The filter on "${column.trim()}" needs a value.`;
  if (NUMERIC_OPS.has(operator) && parseNumber(value) === null) return `The filter on "${column.trim()}" compares numbers, so its value must be a number.`;
  return { column: column.trim(), op: operator, value };
}

export function describeCondition(condition: Condition): string {
  const label = OPERATORS.find((item) => item.value === condition.op)?.label ?? condition.op;
  return NO_VALUE_OPS.has(condition.op) ? `${condition.column} ${label}` : `${condition.column} ${label} ${condition.value}`;
}

/**
 * Column names and text comparisons ignore upper and lower case, so the stored settings are
 * lower-cased. Two agents that behave the same then also look the same to the
 * no-duplicate rule.
 */
export function canonicalRules(config: Record<string, string>): Record<string, string> {
  const output: Record<string, string> = { ...config };
  for (const key of FILTER_KEYS) {
    const parsed = parseCondition(config[key]);
    if (parsed !== null && typeof parsed !== "string") output[key] = `${parsed.column.toLowerCase()}|${parsed.op}|${parsed.value.toLowerCase()}`;
  }
  for (const key of COLUMN_KEYS) if (config[key]) output[key] = config[key].trim().toLowerCase();
  return output;
}

function findColumn(table: Table, name: string): number {
  const wanted = name.trim().toLowerCase();
  const index = table.header.findIndex((column) => column.trim().toLowerCase() === wanted);
  if (index === -1) throw new CapabilityInputError(`The file has no column called "${name}". Its columns are: ${table.header.join(", ")}.`);
  return index;
}

function matches(cell: string, condition: Condition): boolean {
  const text = cell.trim();
  switch (condition.op) {
    case "eq":
    case "ne": {
      // Numbers compare by value, so "100" matches "100.00" and "1,000" matches "1000".
      const left = parseNumber(text);
      const right = parseNumber(condition.value);
      const same = left !== null && right !== null ? left === right : text.toLowerCase() === condition.value.toLowerCase();
      return condition.op === "eq" ? same : !same;
    }
    case "contains":
      return text.toLowerCase().includes(condition.value.toLowerCase());
    case "empty":
      return text === "";
    case "notempty":
      return text !== "";
    default: {
      const left = parseNumber(text);
      const right = parseNumber(condition.value);
      if (left === null || right === null) return false;
      if (condition.op === "gt") return left > right;
      if (condition.op === "gte") return left >= right;
      if (condition.op === "lt") return left < right;
      return left <= right;
    }
  }
}

/** Null means "no numbers to calculate with", which is shown as n/a, never as 0. */
function calculate(values: number[], calculation: Calculation, rowCount: number): number | null {
  if (calculation === "count") return rowCount;
  if (values.length === 0) return null;
  if (calculation === "sum") return preciseSum(values);
  if (calculation === "average") return preciseSum(values) / values.length;
  // A loop, not Math.min(...values): spreading 100,000+ values exceeds the call stack.
  let result = values[0] ?? 0;
  for (const value of values) {
    if (calculation === "min" ? value < result : value > result) result = value;
  }
  return result;
}

/** Second, independent way of calculating, used to check the result. Plain loops, reverse order. */
function recalculate(values: number[], calculation: Calculation, rowCount: number): number | null {
  if (calculation === "count") {
    let count = 0;
    for (let i = rowCount; i > 0; i -= 1) count += 1;
    return count;
  }
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  if (calculation === "min") return sorted[0] ?? null;
  if (calculation === "max") return sorted[sorted.length - 1] ?? null;
  let sum = 0;
  for (let i = values.length - 1; i >= 0; i -= 1) sum += values[i] ?? 0;
  return calculation === "sum" ? sum : sum / values.length;
}

const display = (value: number | null) => (value === null ? "n/a" : formatNumber(value));
const agrees = (a: number | null, b: number | null) => (a === null || b === null ? a === b : nearlyEqual(a, b));

export const csvRules: Capability = {
  key: "csv.rules",
  label: "Spreadsheet rules (build your own)",
  description: "Applies the filters, grouping and calculation you choose to one CSV file, for example the total of Amount per Region for rows where Status is Paid.",
  inputs: { kinds: ["csv"], min: 1, max: 1, help: "Attach one CSV file that has the columns this agent uses." },
  builder: true,
  configFields: [
    { key: "filter1", label: "Only keep rows where", help: "Optional. Leave empty to use every row.", maxLength: 200, type: "condition" },
    { key: "filter2", label: "And where", help: "Optional second filter. Rows must match every filter.", maxLength: 200, type: "condition" },
    { key: "filter3", label: "And where", help: "Optional third filter.", maxLength: 200, type: "condition" },
    { key: "groupBy", label: "Group rows by column", help: "Optional, for example Region. One result row per group.", maxLength: 80 },
    {
      key: "calculation",
      label: "Calculation",
      help: "What to work out for each group, or for all matching rows.",
      maxLength: 10,
      type: "select",
      options: CALCULATIONS.map((item) => ({ value: item.value, label: item.label })),
      required: true,
    },
    { key: "measure", label: "Number column to calculate", help: "Needed for Total, Average, Lowest and Highest, for example Amount.", maxLength: 80 },
    {
      key: "sort",
      label: "Order results",
      help: "Only used when grouping.",
      maxLength: 10,
      type: "select",
      options: [
        { value: "desc", label: "Largest first" },
        { value: "asc", label: "Smallest first" },
        { value: "name", label: "Group name A to Z" },
      ],
    },
    { key: "limit", label: "Show at most", help: "Optional number of result rows, 1 to 1000. Default 100.", maxLength: 4 },
  ],
  keywords: ["filter", "group", "grouped", "rules", "where", "breakdown", "segment"],
  canonicalConfig: canonicalRules,
  validateConfig(config) {
    for (const key of FILTER_KEYS) {
      const parsed = parseCondition(config[key]);
      if (typeof parsed === "string") return parsed;
    }
    for (const key of COLUMN_KEYS) if (config[key]?.includes("|")) return "Column names cannot contain the | character.";
    const calculation = config.calculation ?? "count";
    if (!CALCULATIONS.some((item) => item.value === calculation)) return "Choose a calculation.";
    if (calculation !== "count" && !config.measure) return "Choose the number column to calculate.";
    if (config.limit !== undefined) {
      const limit = Number(config.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 1000) return "Show at most must be a whole number from 1 to 1000.";
    }
    const filters = FILTER_KEYS.filter((key) => config[key]).length;
    if (filters === 0 && !config.groupBy && calculation === "count") return "Add at least one filter, a grouping or a calculation, otherwise this agent only counts rows.";
    return null;
  },
  run(files, config) {
    const file = files[0];
    if (file === undefined) throw new CapabilityInputError("Attach one CSV file.");
    const problem = csvRules.validateConfig?.(config);
    if (problem) throw new CapabilityInputError(`This agent's rules are not valid: ${problem}`);
    const table = parseCsv(file.text);

    const conditions = FILTER_KEYS.map((key) => parseCondition(config[key])).filter((item): item is Condition => item !== null && typeof item !== "string");
    const filterColumns = conditions.map((condition) => findColumn(table, condition.column));
    const calculation = (config.calculation ?? "count") as Calculation;
    const measureIndex = calculation === "count" || !config.measure ? -1 : findColumn(table, config.measure);
    const groupIndex = config.groupBy ? findColumn(table, config.groupBy) : -1;
    const limit = config.limit ? Number(config.limit) : 100;

    const kept = table.rows.filter((row) => conditions.every((condition, i) => matches(row[filterColumns[i] ?? -1] ?? "", condition)));
    const numbersOf = (rows: string[][]) => (measureIndex === -1 ? [] : rows.map((row) => parseNumber(row[measureIndex] ?? "")).filter((value): value is number => value !== null));

    const checks: VerificationCheck[] = [];
    const warnings: string[] = [];
    if (kept.length === 0) warnings.push("No rows matched the filters, so there is nothing to calculate.");
    if (measureIndex !== -1) {
      const blanks = kept.length - numbersOf(kept).length;
      const measureName = table.header[measureIndex] ?? "";
      if (blanks > 0) warnings.push(`${blanks} matching rows have no number in ${measureName} and were left out of the calculation.`);
    }
    const skippedByNumberFilter = conditions.filter((condition) => NUMERIC_OPS.has(condition.op)).length > 0
      ? table.rows.filter((row) => conditions.some((condition, i) => NUMERIC_OPS.has(condition.op) && parseNumber(row[filterColumns[i] ?? -1] ?? "") === null)).length
      : 0;
    if (skippedByNumberFilter > 0) warnings.push(`${skippedByNumberFilter} rows have no number in a column a filter compares as a number, so they were left out.`);

    const calcLabel = CALCULATIONS.find((item) => item.value === calculation)?.label ?? calculation;
    const measureName = measureIndex === -1 ? "" : (table.header[measureIndex] ?? "");
    const resultLabel = calculation === "count" ? "Rows" : `${calcLabel} of ${measureName}`;
    const report: ReportBlock[] = [
      { type: "heading", text: `Results for ${file.name}` },
      {
        type: "list",
        items: [
          conditions.length === 0 ? "Filters: none, every row is used." : `Filters: ${conditions.map(describeCondition).join(" and ")}.`,
          groupIndex === -1 ? "No grouping." : `Grouped by ${table.header[groupIndex]}.`,
          `Calculation: ${resultLabel}.`,
          `${kept.length} of ${table.rows.length} rows matched.`,
        ],
      },
    ];

    let summary: string;
    let data: Record<string, unknown>;
    if (groupIndex === -1) {
      const values = numbersOf(kept);
      const result = calculate(values, calculation, kept.length);
      const second = recalculate(values, calculation, kept.length);
      checks.push({ name: `${resultLabel} recalculated a second way`, passed: agrees(result, second), detail: `Both methods give ${display(result)}.` });
      report.push({ type: "table", columns: [resultLabel], rows: [[display(result)]] });
      summary = `${resultLabel}: ${display(result)} across ${kept.length} matching rows.`;
      data = { matched: kept.length, result };
    } else {
      const groups = new Map<string, string[][]>();
      for (const row of kept) {
        const name = (row[groupIndex] ?? "").trim() || "(empty)";
        const rows = groups.get(name);
        if (rows) rows.push(row);
        else groups.set(name, [row]);
      }
      let results = [...groups.entries()].map(([name, rows]) => {
        const values = numbersOf(rows);
        return { name, rows: rows.length, value: calculate(values, calculation, rows.length), check: recalculate(values, calculation, rows.length) };
      });
      const mismatched = results.filter((item) => !agrees(item.value, item.check)).length;
      checks.push({ name: `Every group's ${resultLabel.toLowerCase()} recalculated a second way`, passed: mismatched === 0, detail: mismatched === 0 ? `All ${results.length} groups agree.` : `${mismatched} groups differ.` });
      if (calculation === "sum" || calculation === "count") {
        const overall = calculation === "sum" ? recalculate(numbersOf(kept), "sum", kept.length) : kept.length;
        const ofGroups = preciseSum(results.map((item) => item.value ?? 0));
        checks.push({ name: `Groups add up to the ${calculation === "sum" ? "overall total" : "matching rows"}`, passed: agrees(overall ?? 0, ofGroups), detail: `Overall ${display(overall ?? 0)}.` });
      }
      const sort = config.sort ?? "desc";
      // Groups without numbers (n/a) always go last.
      const valueOf = (item: { value: number | null }) => item.value ?? (sort === "asc" ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
      results.sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "asc" ? valueOf(a) - valueOf(b) || a.name.localeCompare(b.name) : valueOf(b) - valueOf(a) || a.name.localeCompare(b.name)));
      const total = results.length;
      if (results.length > limit) {
        warnings.push(`Showing ${limit} of ${results.length} groups.`);
        results = results.slice(0, limit);
      }
      report.push({
        type: "table",
        columns: [table.header[groupIndex] ?? "Group", "Rows", ...(calculation === "count" ? [] : [resultLabel])],
        rows: results.map((item) => [item.name, String(item.rows), ...(calculation === "count" ? [] : [display(item.value)])]),
      });
      summary = `${total} groups by ${table.header[groupIndex]} from ${kept.length} matching rows.`;
      data = { matched: kept.length, groups: results.map(({ name, rows, value }) => ({ name, rows, value })) };
    }
    return { summary, report, checks, warnings, data };
  },
};

// CSV parsing and numeric helpers. RFC 4180 style: quoted fields, escaped quotes,
// CRLF or LF line endings, optional UTF-8 byte-order mark.

import { CapabilityInputError } from "./types.ts";

export type Table = { header: string[]; rows: string[][] };

const MAX_ROWS = 200_000;

export function parseCsv(text: string): Table {
  const source = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  let i = 0;

  const endRecord = () => {
    record.push(field);
    field = "";
    // Skip fully empty lines.
    if (!(record.length === 1 && record[0] === "")) {
      records.push(record);
      if (records.length > MAX_ROWS + 1) {
        throw new CapabilityInputError(`The file has more than ${MAX_ROWS} rows.`);
      }
    }
    record = [];
  };

  while (i < source.length) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }
    if (char === '"' && field === "") {
      inQuotes = true;
    } else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      endRecord();
    } else if (char === "\r") {
      if (source[i + 1] === "\n") i += 1;
      endRecord();
    } else {
      field += char;
    }
    i += 1;
  }
  if (inQuotes) {
    throw new CapabilityInputError("The file has a quoted value that is never closed.");
  }
  if (field !== "" || record.length > 0) endRecord();

  const [header, ...rows] = records;
  if (header === undefined || header.every((cell) => cell.trim() === "")) {
    throw new CapabilityInputError("The file is empty or has no header row.");
  }
  return { header: header.map((cell) => cell.trim()), rows };
}

/**
 * Parse a business-formatted number: "1,234.50", "$1,234", "€ 99", "(120)" or "-120".
 * Returns null when the value is not a number.
 */
export function parseNumber(raw: string): number | null {
  let value = raw.trim();
  if (value === "") return null;
  let negative = false;
  if (value.startsWith("(") && value.endsWith(")")) {
    negative = true;
    value = value.slice(1, -1).trim();
  }
  value = value.replace(/^[$€£₹¥]\s*/, "").replace(/\s*[$€£₹¥]$/, "");
  if (value.endsWith("%")) value = value.slice(0, -1);
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) value = value.replace(/,/g, "");
  if (!/^-?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i.test(value)) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return negative ? -parsed : parsed;
}

/** Column is numeric when at least 90% of its non-empty values parse as numbers. */
export function isNumericColumn(values: string[]): boolean {
  const nonEmpty = values.filter((value) => value.trim() !== "");
  if (nonEmpty.length === 0) return false;
  const numeric = nonEmpty.filter((value) => parseNumber(value) !== null).length;
  return numeric / nonEmpty.length >= 0.9;
}

export function column(table: Table, index: number): string[] {
  return table.rows.map((row) => row[index] ?? "");
}

/** Round for display without losing sign or introducing "-0". */
export function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return safe.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function formatPercent(before: number, after: number): string {
  if (before === 0) return after === 0 ? "0%" : "n/a (from zero)";
  const change = ((after - before) / Math.abs(before)) * 100;
  return `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`;
}

/** Sum that tolerates float error by using cents-scale integers where possible. */
export function preciseSum(values: number[]): number {
  let sum = 0;
  let compensation = 0;
  for (const value of values) {
    const y = value - compensation;
    const t = sum + y;
    compensation = t - sum - y;
    sum = t;
  }
  return sum;
}

export function nearlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
}

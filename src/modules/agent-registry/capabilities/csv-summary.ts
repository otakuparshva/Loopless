import {
  column,
  formatNumber,
  isNumericColumn,
  nearlyEqual,
  parseCsv,
  parseNumber,
  preciseSum,
} from "./csv.ts";
import {
  CapabilityInputError,
  type Capability,
  type ReportBlock,
  type VerificationCheck,
} from "./types.ts";

type ColumnSummary = {
  name: string;
  filled: number;
  empty: number;
  numeric: boolean;
  total?: number;
  min?: number;
  max?: number;
  average?: number;
};

export const csvSummary: Capability = {
  key: "csv.summary",
  label: "Spreadsheet summary",
  description: "Counts rows, describes each column and totals numeric columns in one CSV file.",
  inputs: { kinds: ["csv"], min: 1, max: 1, help: "Attach one CSV file." },
  configFields: [],
  keywords: ["summary", "summarise", "summarize", "overview", "totals", "spreadsheet", "csv", "columns", "describe"],
  run(files) {
    const file = files[0];
    if (file === undefined) throw new CapabilityInputError("Attach one CSV file.");
    const table = parseCsv(file.text);
    const warnings: string[] = [];
    const checks: VerificationCheck[] = [];

    const duplicates = table.header.filter((name, index) => table.header.indexOf(name) !== index);
    checks.push({
      name: "Column names are unique",
      passed: duplicates.length === 0,
      detail: duplicates.length === 0 ? "All column names are different." : `Repeated: ${[...new Set(duplicates)].join(", ")}`,
    });

    const ragged = table.rows.filter((row) => row.length !== table.header.length).length;
    checks.push({
      name: "Every row has the same number of values as the header",
      passed: ragged === 0,
      detail: ragged === 0 ? `All ${table.rows.length} rows match.` : `${ragged} rows have a different number of values.`,
    });
    if (ragged > 0) warnings.push(`${ragged} rows do not match the header and may be read incorrectly.`);

    const columns: ColumnSummary[] = table.header.map((name, index) => {
      const values = column(table, index);
      const empty = values.filter((value) => value.trim() === "").length;
      const summary: ColumnSummary = { name: name || `Column ${index + 1}`, filled: values.length - empty, empty, numeric: false };
      if (isNumericColumn(values)) {
        const numbers = values.map(parseNumber).filter((value): value is number => value !== null);
        summary.numeric = true;
        summary.total = preciseSum(numbers);
        summary.min = Math.min(...numbers);
        summary.max = Math.max(...numbers);
        summary.average = numbers.length > 0 ? summary.total / numbers.length : 0;

        // Independent recomputation in reverse order with a plain loop.
        let reverse = 0;
        for (let i = numbers.length - 1; i >= 0; i -= 1) reverse += numbers[i] ?? 0;
        checks.push({
          name: `Total of "${summary.name}" recomputed`,
          passed: nearlyEqual(reverse, summary.total),
          detail: `Both methods give ${formatNumber(summary.total)}.`,
        });
      }
      return summary;
    });

    const numericColumns = columns.filter((col) => col.numeric);
    const report: ReportBlock[] = [
      { type: "heading", text: `Summary of ${file.name}` },
      {
        type: "paragraph",
        text: `${table.rows.length} rows and ${table.header.length} columns. ${numericColumns.length} columns contain numbers.`,
      },
      {
        type: "table",
        columns: ["Column", "Filled", "Empty", "Total", "Lowest", "Highest", "Average"],
        rows: columns.map((col) => [
          col.name,
          String(col.filled),
          String(col.empty),
          col.total === undefined ? "" : formatNumber(col.total),
          col.min === undefined ? "" : formatNumber(col.min),
          col.max === undefined ? "" : formatNumber(col.max),
          col.average === undefined ? "" : formatNumber(col.average),
        ]),
      },
    ];

    return {
      summary: `${file.name} has ${table.rows.length} rows across ${table.header.length} columns.`,
      report,
      checks,
      warnings,
      data: { rows: table.rows.length, columns },
    };
  },
};

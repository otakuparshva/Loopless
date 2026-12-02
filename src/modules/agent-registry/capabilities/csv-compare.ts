import {
  column,
  formatNumber,
  formatPercent,
  isNumericColumn,
  nearlyEqual,
  parseCsv,
  parseNumber,
  preciseSum,
  type Table,
} from "./csv.ts";
import {
  CapabilityInputError,
  type Capability,
  type ReportBlock,
  type VerificationCheck,
} from "./types.ts";

function hasUniqueValues(table: Table, index: number): boolean {
  const values = column(table, index).map((value) => value.trim());
  return values.every((value) => value !== "") && new Set(values).size === values.length;
}

function chooseKey(before: Table, after: Table, requested: string | undefined): string {
  const common = before.header.filter((name) => after.header.includes(name));
  if (requested !== undefined && requested.trim() !== "") {
    const name = requested.trim();
    if (!common.includes(name)) {
      throw new CapabilityInputError(`Both files need a column named "${name}".`);
    }
    return name;
  }
  for (const name of common) {
    const b = before.header.indexOf(name);
    const a = after.header.indexOf(name);
    if (!isNumericColumn(column(before, b)) && hasUniqueValues(before, b) && hasUniqueValues(after, a)) {
      return name;
    }
  }
  throw new CapabilityInputError(
    "Loopless could not find a column that identifies each row in both files, such as a product or customer ID. Create a custom agent with the identifying column set.",
  );
}

function toMap(table: Table, keyIndex: number): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of table.rows) {
    const key = (row[keyIndex] ?? "").trim();
    if (key === "") continue;
    if (map.has(key)) {
      throw new CapabilityInputError(`The value "${key}" appears more than once in the identifying column.`);
    }
    map.set(key, row);
  }
  return map;
}

function valueAt(row: string[] | undefined, index: number): number {
  if (row === undefined) return 0;
  return parseNumber(row[index] ?? "") ?? 0;
}

export const csvCompare: Capability = {
  key: "csv.compare",
  label: "Period comparison",
  description: "Compares two CSV files row by row and reports added, removed and changed values.",
  inputs: {
    kinds: ["csv"],
    min: 2,
    max: 2,
    help: "Attach two CSV files: the earlier period first, then the later period.",
  },
  configFields: [
    { key: "keyColumn", label: "Identifying column", help: "Column that identifies each row, for example SKU or Customer ID.", maxLength: 80 },
    { key: "measureColumn", label: "Main number column", help: "Column used to rank the biggest changes, for example Revenue.", maxLength: 80 },
  ],
  keywords: ["compare", "comparison", "difference", "differences", "change", "changes", "versus", "vs", "month", "period", "growth", "variance"],
  run(files, config) {
    const [first, second] = files;
    if (first === undefined || second === undefined) {
      throw new CapabilityInputError("Attach two CSV files: the earlier period first, then the later period.");
    }
    const before = parseCsv(first.text);
    const after = parseCsv(second.text);
    const keyName = chooseKey(before, after, config.keyColumn);
    const beforeKey = before.header.indexOf(keyName);
    const afterKey = after.header.indexOf(keyName);
    const beforeRows = toMap(before, beforeKey);
    const afterRows = toMap(after, afterKey);

    const measures = before.header.filter((name) => {
      if (name === keyName || !after.header.includes(name)) return false;
      return isNumericColumn(column(before, before.header.indexOf(name))) &&
        isNumericColumn(column(after, after.header.indexOf(name)));
    });
    if (measures.length === 0) {
      throw new CapabilityInputError("The two files have no number columns in common to compare.");
    }

    const requestedMeasure = config.measureColumn?.trim();
    if (requestedMeasure && !measures.includes(requestedMeasure)) {
      throw new CapabilityInputError(`"${requestedMeasure}" is not a number column found in both files.`);
    }
    const mainMeasure = requestedMeasure || measures[0] || "";

    const added = [...afterRows.keys()].filter((key) => !beforeRows.has(key));
    const removed = [...beforeRows.keys()].filter((key) => !afterRows.has(key));
    const allKeys = [...new Set([...beforeRows.keys(), ...afterRows.keys()])];

    const checks: VerificationCheck[] = [];
    const totals = measures.map((name) => {
      const b = before.header.indexOf(name);
      const a = after.header.indexOf(name);
      const totalBefore = preciseSum([...beforeRows.values()].map((row) => valueAt(row, b)));
      const totalAfter = preciseSum([...afterRows.values()].map((row) => valueAt(row, a)));
      // Verification: the row-level changes must add up to the change in totals.
      const rowChanges = preciseSum(allKeys.map((key) => valueAt(afterRows.get(key), a) - valueAt(beforeRows.get(key), b)));
      checks.push({
        name: `Row changes add up to the total change in "${name}"`,
        passed: nearlyEqual(rowChanges, totalAfter - totalBefore),
        detail: `Sum of row changes ${formatNumber(rowChanges)}, change in totals ${formatNumber(totalAfter - totalBefore)}.`,
      });
      return { name, totalBefore, totalAfter };
    });

    const b = before.header.indexOf(mainMeasure);
    const a = after.header.indexOf(mainMeasure);
    const changes = allKeys
      .map((key) => ({ key, before: valueAt(beforeRows.get(key), b), after: valueAt(afterRows.get(key), a) }))
      .map((row) => ({ ...row, change: row.after - row.before }))
      .filter((row) => row.change !== 0)
      .sort((x, y) => Math.abs(y.change) - Math.abs(x.change));

    const warnings: string[] = [];
    const ignored = after.header.filter((name) => !before.header.includes(name));
    if (ignored.length > 0) warnings.push(`Columns only in the later file were not compared: ${ignored.join(", ")}.`);

    const main = totals.find((total) => total.name === mainMeasure);
    const report: ReportBlock[] = [
      { type: "heading", text: `${first.name} compared with ${second.name}` },
      {
        type: "paragraph",
        text: `Rows are matched on "${keyName}". ${added.length} rows were added, ${removed.length} were removed and ${changes.length} changed in "${mainMeasure}".`,
      },
      {
        type: "table",
        columns: ["Measure", "Earlier total", "Later total", "Change", "Change %"],
        rows: totals.map((total) => [
          total.name,
          formatNumber(total.totalBefore),
          formatNumber(total.totalAfter),
          formatNumber(total.totalAfter - total.totalBefore),
          formatPercent(total.totalBefore, total.totalAfter),
        ]),
      },
      { type: "heading", text: `Largest changes in "${mainMeasure}"` },
      changes.length === 0
        ? { type: "paragraph", text: "No row changed." }
        : {
            type: "table",
            columns: [keyName, "Earlier", "Later", "Change"],
            rows: changes.slice(0, 10).map((row) => [
              row.key,
              formatNumber(row.before),
              formatNumber(row.after),
              formatNumber(row.change),
            ]),
          },
    ];
    if (added.length > 0) {
      report.push({ type: "heading", text: "Added rows" }, { type: "list", items: added.slice(0, 50) });
    }
    if (removed.length > 0) {
      report.push({ type: "heading", text: "Removed rows" }, { type: "list", items: removed.slice(0, 50) });
    }

    const summary = main === undefined
      ? `Compared ${allKeys.length} rows.`
      : `Total "${mainMeasure}" went from ${formatNumber(main.totalBefore)} to ${formatNumber(main.totalAfter)} (${formatPercent(main.totalBefore, main.totalAfter)}).`;

    return { summary, report, checks, warnings, data: { keyColumn: keyName, totals, added, removed } };
  },
};

/** Example requests the built-in agents can actually complete. */
export const TASK_EXAMPLES = [
  { label: "Summarise a CSV", text: "Summarise the attached sales CSV: row count, totals and averages for each numeric column." },
  { label: "Compare two months", text: "Compare the May and June sales CSV files and show which products changed the most." },
  { label: "Overview a document", text: "Describe the length, structure and most frequent words of the attached document." },
  { label: "Inspect JSON", text: "Inspect the attached JSON export and describe its structure and fields." },
] as const;

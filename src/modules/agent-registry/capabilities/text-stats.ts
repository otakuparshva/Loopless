import { CapabilityInputError, type Capability, type ReportBlock } from "./types.ts";

// English stop words only. Other languages are counted without filtering.
const STOP_WORDS = new Set(
  "a an and are as at be but by for from has have he her his i in is it its of on or our she so that the their them they this to was we were will with you your not can all any been do if into more than then there these those which who what when where why how".split(
    " ",
  ),
);

export const textStats: Capability = {
  key: "text.stats",
  label: "Document overview",
  description: "Describes the length, structure and most frequent words of a text or Markdown file.",
  inputs: { kinds: ["txt", "md"], min: 1, max: 1, help: "Attach one text or Markdown file." },
  configFields: [],
  keywords: ["document", "text", "notes", "report", "words", "length", "headings", "outline", "markdown", "read"],
  run(files) {
    const file = files[0];
    if (file === undefined) throw new CapabilityInputError("Attach one text or Markdown file.");
    const text = file.text.replace(/^\uFEFF/, "");
    if (text.trim() === "") throw new CapabilityInputError("The document is empty.");

    const lines = text.split(/\r?\n/);
    const paragraphs = text.split(/\r?\n\s*\r?\n/).filter((block) => block.trim() !== "").length;
    const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
    const headings = file.kind === "md"
      ? lines.filter((line) => /^#{1,6}\s+\S/.test(line)).map((line) => line.replace(/^#{1,6}\s+/, "").trim())
      : [];

    const counts = new Map<string, number>();
    for (const word of words) {
      const lower = word.toLowerCase();
      if (lower.length < 3 || STOP_WORDS.has(lower)) continue;
      counts.set(lower, (counts.get(lower) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 10);
    const minutes = Math.max(1, Math.round(words.length / 200));

    // Verification: an independent whitespace count should be close to the word count.
    const roughCount = text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
    const difference = Math.abs(roughCount - words.length);

    const report: ReportBlock[] = [
      { type: "heading", text: `Overview of ${file.name}` },
      {
        type: "table",
        columns: ["Measure", "Value"],
        rows: [
          ["Words", String(words.length)],
          ["Characters", String(text.length)],
          ["Lines", String(lines.length)],
          ["Paragraphs", String(paragraphs)],
          ["Estimated reading time", `${minutes} min`],
        ],
      },
    ];
    if (headings.length > 0) report.push({ type: "heading", text: "Headings" }, { type: "list", items: headings.slice(0, 50) });
    if (top.length > 0) {
      report.push(
        { type: "heading", text: "Most frequent words" },
        { type: "table", columns: ["Word", "Times used"], rows: top.map(([word, count]) => [word, String(count)]) },
      );
    }

    return {
      summary: `${file.name} has ${words.length} words in ${paragraphs} paragraphs.`,
      report,
      checks: [
        {
          name: "Word count confirmed by a second method",
          passed: difference <= Math.max(5, words.length * 0.1),
          detail: `Tokenised count ${words.length}, whitespace count ${roughCount}.`,
        },
      ],
      warnings: ["Common-word filtering is applied to English only."],
      data: { words: words.length, paragraphs, headings: headings.length },
    };
  },
};

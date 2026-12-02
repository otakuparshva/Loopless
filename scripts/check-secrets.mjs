// Scans tracked and untracked-but-not-ignored files for committed secrets.
// Prints file, line and pattern name only, never the matched value.
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

import { isForbiddenEnvFile, scanText } from "./secret-patterns.mjs";

const MAX_BYTES = 1_000_000;
const SKIP = new Set(["package-lock.json"]);

function listFiles() {
  const output = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return output.split("\0").filter(Boolean);
}

let failures = 0;

for (const file of listFiles()) {
  if (isForbiddenEnvFile(file)) {
    console.error(`FORBIDDEN FILE: ${file} must not be committed`);
    failures += 1;
    continue;
  }
  if (SKIP.has(file.split("/").pop() ?? file)) continue;

  let stats;
  try {
    stats = statSync(file);
  } catch {
    continue; // deleted in the working tree
  }
  if (!stats.isFile() || stats.size > MAX_BYTES) continue;

  const buffer = readFileSync(file);
  if (buffer.includes(0)) continue; // binary

  for (const finding of scanText(buffer.toString("utf8"))) {
    console.error(`POSSIBLE SECRET: ${file}:${finding.line} (${finding.name})`);
    failures += 1;
  }
}

if (failures > 0) {
  console.error(`\nSecret check failed with ${failures} finding(s).`);
  process.exit(1);
}
console.log("Secret check passed.");

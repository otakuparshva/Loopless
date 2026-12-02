// Tests for the local permission rules in the Loopless companion. These rules are the
// last line of defence on the user's computer, so each boundary is checked.
import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";

import { chooseOption, decidePermission, isInside, safeFileName, validateServer } from "../public/companion/loopless-companion.mjs";

const folder = path.resolve("/tmp/loopless-jobs/job-1");
const inside = path.join(folder, "notes.md");
const outside = path.resolve("/tmp/loopless-jobs/other/secret.txt");

describe("isInside", () => {
  it("accepts the folder and files in it", () => {
    assert.equal(isInside(folder, folder), true);
    assert.equal(isInside(folder, inside), true);
    assert.equal(isInside(folder, "notes.md"), true);
  });

  it("rejects parent traversal, sibling folders and empty paths", () => {
    assert.equal(isInside(folder, "../other/secret.txt"), false);
    assert.equal(isInside(folder, outside), false);
    assert.equal(isInside(folder, `${folder}-evil/file.txt`), false);
    assert.equal(isInside(folder, ""), false);
  });
});

describe("decidePermission", () => {
  it("always blocks commands, web access and mode changes", () => {
    for (const kind of ["execute", "fetch", "switch_mode"]) {
      assert.equal(decidePermission({ kind, locations: [{ path: inside }] }, folder, true).decision, "deny");
    }
  });

  it("allows reading inside the folder and blocks reading outside", () => {
    assert.equal(decidePermission({ kind: "read", locations: [{ path: inside }] }, folder, false).decision, "allow");
    assert.equal(decidePermission({ kind: "read", locations: [{ path: outside }] }, folder, false).decision, "deny");
    assert.equal(decidePermission({ kind: "search", locations: [{ path: inside }, { path: outside }] }, folder, false).decision, "deny");
  });

  it("asks when Kiro does not say which files it will read", () => {
    assert.equal(decidePermission({ kind: "read" }, folder, false).decision, "ask");
  });

  it("blocks edits on read-only jobs, even inside the folder", () => {
    assert.equal(decidePermission({ kind: "edit", locations: [{ path: inside }] }, folder, false).decision, "deny");
    assert.equal(decidePermission({ kind: "delete", locations: [{ path: inside }] }, folder, false).decision, "deny");
  });

  it("allows edits inside the folder when the user allowed edits, and asks for deletes", () => {
    assert.equal(decidePermission({ kind: "edit", locations: [{ path: inside }] }, folder, true).decision, "allow");
    assert.equal(decidePermission({ kind: "edit", locations: [{ path: outside }] }, folder, true).decision, "deny");
    assert.equal(decidePermission({ kind: "delete", locations: [{ path: inside }] }, folder, true).decision, "ask");
  });

  it("asks about unknown actions instead of allowing them", () => {
    assert.equal(decidePermission({ kind: "other" }, folder, true).decision, "ask");
    assert.equal(decidePermission({}, folder, true).decision, "ask");
  });
});

describe("chooseOption", () => {
  const options = [
    { optionId: "a1", kind: "allow_once" },
    { optionId: "a2", kind: "allow_always" },
    { optionId: "r1", kind: "reject_once" },
  ];

  it("never picks an 'always allow' option", () => {
    assert.equal(chooseOption(options, true), "a1");
    assert.equal(chooseOption([{ optionId: "a2", kind: "allow_always" }], true), null);
  });

  it("picks a reject option to deny", () => {
    assert.equal(chooseOption(options, false), "r1");
    assert.equal(chooseOption(undefined, false), null);
  });
});

describe("safeFileName", () => {
  it("strips folders and odd characters, and avoids name clashes", () => {
    const taken = new Set();
    assert.equal(safeFileName("../../etc/passwd", taken), "passwd");
    assert.equal(safeFileName("report.csv", taken), "report.csv");
    assert.equal(safeFileName("report.csv", taken), "report (2).csv");
    assert.equal(safeFileName("..hidden", taken), "hidden");
    assert.equal(safeFileName("a<b>:c.txt", taken), "a_b__c.txt");
  });
});

describe("validateServer", () => {
  it("requires HTTPS except on this computer", () => {
    assert.equal(validateServer("https://loopless.example.com/path"), "https://loopless.example.com");
    assert.equal(validateServer("http://localhost:3000"), "http://localhost:3000");
    assert.equal(validateServer("http://loopless.example.com"), null);
    assert.equal(validateServer("file:///etc/passwd"), null);
    assert.equal(validateServer("not a url"), null);
  });
});

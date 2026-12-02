#!/usr/bin/env node
// @ts-check
/**
 * Loopless companion (Phase 9, decisions D-053 to D-057).
 *
 * Runs on your own computer. It connects OUTBOUND to Loopless, picks up Kiro jobs you
 * created, asks you before each job starts, and runs your own Kiro CLI through its
 * documented Agent Client Protocol interface (`kiro-cli acp`).
 *
 * What it never does:
 *   - open a network port (nothing on the internet or in your browser can connect to it);
 *   - read, copy or send your Kiro login (Kiro CLI keeps that itself);
 *   - run shell commands or let Kiro run them, or let Kiro use the web;
 *   - let Kiro touch files outside the job's own folder;
 *   - start a job without you typing "yes" in this window.
 *
 * Needs Node.js 22 or newer. No other downloads.
 *
 *   node loopless-companion.mjs pair ABCD-EFGH --server https://your-loopless-site
 *   node loopless-companion.mjs start
 *   node loopless-companion.mjs status
 *   node loopless-companion.mjs forget
 */

import { spawn } from "node:child_process";
import { appendFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, hostname, platform } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

export const VERSION = "0.1.0";

const HEARTBEAT_MS = 20_000;
const POLL_MS = 5_000;
const FLUSH_MS = 1_500;
const KIRO_RECHECK_MS = 5 * 60_000;
const CONSENT_TIMEOUT_MS = 10 * 60_000;
const ASK_TIMEOUT_MS = 2 * 60_000;
const JOB_TIMEOUT_MS = 30 * 60_000;
const CANCEL_GRACE_MS = 10_000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 190_000;
const MAX_CHUNK = 18_000;

// ---------------------------------------------------------------------------- Paths and config

export function dataDir() {
  if (platform() === "win32") return path.join(process.env.APPDATA ?? path.join(homedir(), "AppData", "Roaming"), "Loopless");
  if (platform() === "darwin") return path.join(homedir(), "Library", "Application Support", "Loopless");
  return path.join(process.env.XDG_CONFIG_HOME ?? path.join(homedir(), ".config"), "loopless");
}

const configPath = () => path.join(dataDir(), "companion.json");

/** @typedef {{ server: string; token: string; deviceName: string }} Config */

/** @returns {Promise<Config | null>} */
async function loadConfig() {
  try {
    const value = JSON.parse(await readFile(configPath(), "utf8"));
    if (typeof value.server === "string" && typeof value.token === "string") return value;
    return null;
  } catch {
    return null;
  }
}

/** @param {Config} config */
async function saveConfig(config) {
  await mkdir(dataDir(), { recursive: true });
  // Readable by your user account only (on Windows, the folder is already private to you).
  await writeFile(configPath(), JSON.stringify(config, null, 2), { encoding: "utf8", mode: 0o600 });
}

/** Only HTTPS, except for a Loopless running on this same computer during testing. */
export function validateServer(input) {
  let url;
  try {
    url = new URL(String(input));
  } catch {
    return null;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  return url.origin;
}

async function logActivity(entry) {
  try {
    await mkdir(dataDir(), { recursive: true });
    await appendFile(path.join(dataDir(), "activity.log"), `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`, "utf8");
  } catch {
    // The local log is a convenience; failing to write it must not stop a job report.
  }
}

// ---------------------------------------------------------------------------- Terminal

const say = (text = "") => process.stdout.write(`${text}\n`);

/** @type {import("node:readline").Interface | null} */
let rl = null;

/**
 * Ask a question in this window. Without an interactive terminal the answer is always
 * "no", so a job can never be approved silently.
 * @param {string} question
 * @param {number} timeoutMs
 * @returns {Promise<boolean>}
 */
function askYesNo(question, timeoutMs) {
  if (!process.stdin.isTTY) {
    say(`${question} -> declined (no interactive window to ask you in)`);
    return Promise.resolve(false);
  }
  rl ??= createInterface({ input: process.stdin, output: process.stdout });
  const reader = rl;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      say("\n(no answer in time: declined)");
      resolve(false);
    }, timeoutMs);
    reader.question(`${question} Type yes or no: `, (answer) => {
      clearTimeout(timer);
      resolve(answer.trim().toLowerCase() === "yes" || answer.trim().toLowerCase() === "y");
    });
  });
}

// ---------------------------------------------------------------------------- Loopless API

class ApiError extends Error {
  /** @param {string} message @param {number} status */
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/**
 * @param {Config | { server: string; token?: string }} config
 * @param {string} route
 * @param {unknown} body
 */
async function api(config, route, body) {
  /** @type {Record<string, string>} */
  const headers = { "content-type": "application/json", "user-agent": `loopless-companion/${VERSION}` };
  if (config.token) headers.authorization = `Bearer ${config.token}`;
  const response = await fetch(`${config.server}${route}`, { method: "POST", headers, body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(20_000) });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) throw new ApiError(payload?.error?.message ?? `Loopless answered ${response.status}.`, response.status);
  return payload;
}

// ---------------------------------------------------------------------------- Kiro CLI checks

/**
 * Run a program directly (never through a shell) and collect its output.
 * @param {string} command @param {string[]} args @param {number} timeoutMs
 * @returns {Promise<{ code: number | null; stdout: string; missing: boolean }>}
 */
function runQuiet(command, args, timeoutMs) {
  return new Promise((resolve) => {
    let stdout = "";
    let settled = false;
    const finish = (value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    let child;
    try {
      child = spawn(command, args, { shell: false, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch {
      finish({ code: null, stdout: "", missing: true });
      return;
    }
    const timer = setTimeout(() => {
      child.kill();
      finish({ code: null, stdout, missing: false });
    }, timeoutMs);
    child.stdout?.on("data", (chunk) => (stdout += String(chunk)));
    child.on("error", (error) => {
      clearTimeout(timer);
      finish({ code: null, stdout: "", missing: /** @type {NodeJS.ErrnoException} */ (error).code === "ENOENT" });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      finish({ code, stdout, missing: false });
    });
  });
}

/**
 * Uses only documented commands: `kiro-cli whoami` reports the active sign-in.
 * @returns {Promise<{ kiroStatus: "ready" | "not_installed" | "signed_out" | "error"; kiroVersion: string | null }>}
 */
export async function checkKiro() {
  const whoami = await runQuiet("kiro-cli", ["whoami"], 20_000);
  if (whoami.missing) return { kiroStatus: "not_installed", kiroVersion: null };
  const version = await runQuiet("kiro-cli", ["--version"], 10_000);
  const kiroVersion = version.code === 0 ? version.stdout.trim().split(/\r?\n/)[0]?.slice(0, 60) || null : null;
  if (whoami.code === 0) return { kiroStatus: "ready", kiroVersion };
  if (whoami.code === null) return { kiroStatus: "error", kiroVersion };
  return { kiroStatus: "signed_out", kiroVersion };
}

// ---------------------------------------------------------------------------- Permission policy

/** True when `candidate` is the folder itself or inside it. */
export function isInside(folder, candidate) {
  if (typeof candidate !== "string" || candidate === "") return false;
  const resolved = path.resolve(folder, candidate);
  const relative = path.relative(folder, resolved);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

/**
 * Decide a Kiro permission request. Loopless's rules are applied here, on your computer,
 * independently of anything the website or Kiro says.
 * @param {{ kind?: string; locations?: Array<{ path?: string }>; title?: string }} toolCall
 * @param {string} folder
 * @param {boolean} allowEdits
 * @returns {{ decision: "allow" | "deny" | "ask"; reason: string }}
 */
export function decidePermission(toolCall, folder, allowEdits) {
  const kind = typeof toolCall?.kind === "string" ? toolCall.kind : "other";
  const paths = Array.isArray(toolCall?.locations) ? toolCall.locations.map((location) => location?.path).filter((value) => typeof value === "string") : [];
  const allInside = paths.length > 0 && paths.every((candidate) => isInside(folder, candidate));
  const anyOutside = paths.some((candidate) => !isInside(folder, candidate));

  if (kind === "execute") return { decision: "deny", reason: "Running commands is blocked by Loopless." };
  if (kind === "fetch") return { decision: "deny", reason: "Web access is blocked by Loopless." };
  if (kind === "switch_mode") return { decision: "deny", reason: "Changing Kiro's mode is blocked by Loopless." };
  if (kind === "think") return { decision: "allow", reason: "Planning step." };
  if (anyOutside) return { decision: "deny", reason: "Outside the job folder." };

  if (kind === "read" || kind === "search") {
    return allInside ? { decision: "allow", reason: "Reading inside the job folder." } : { decision: "ask", reason: "Kiro did not say which files it wants to read." };
  }
  if (kind === "edit") {
    if (!allowEdits) return { decision: "deny", reason: "This job may only read files." };
    return allInside ? { decision: "allow", reason: "Changing a file inside the job folder, as you allowed." } : { decision: "ask", reason: "Kiro did not say which file it wants to change." };
  }
  if (kind === "delete" || kind === "move") {
    if (!allowEdits) return { decision: "deny", reason: "This job may only read files." };
    return { decision: "ask", reason: kind === "delete" ? "Deleting a file." : "Moving a file." };
  }
  return { decision: "ask", reason: "Kiro asked for an action Loopless does not recognise." };
}

/**
 * Pick the ACP option that matches the decision. Never "always": every request is decided
 * on its own.
 * @param {Array<{ optionId: string; kind?: string }>} options
 * @param {boolean} allow
 */
export function chooseOption(options, allow) {
  const list = Array.isArray(options) ? options : [];
  const wanted = allow ? ["allow_once"] : ["reject_once", "reject_always"];
  for (const kind of wanted) {
    const match = list.find((option) => option?.kind === kind);
    if (match) return match.optionId;
  }
  return null;
}

/** File names come from the website: keep only a plain, short base name. */
export function safeFileName(name, taken) {
  const base = path.basename(String(name ?? "")).replace(/[^\p{L}\p{N} ._()-]/gu, "_").replace(/^\.+/, "").slice(0, 120) || "file";
  let candidate = base;
  let counter = 2;
  while (taken.has(candidate.toLowerCase())) {
    const ext = path.extname(base);
    candidate = `${base.slice(0, base.length - ext.length)} (${counter})${ext}`;
    counter += 1;
  }
  taken.add(candidate.toLowerCase());
  return candidate;
}

// ---------------------------------------------------------------------------- ACP client

/** Minimal JSON-RPC 2.0 client over the child's stdin/stdout, one JSON object per line. */
class AcpConnection {
  /**
   * @param {import("node:child_process").ChildProcessWithoutNullStreams} child
   * @param {(method: string, params: any) => Promise<unknown>} onRequest
   * @param {(method: string, params: any) => void} onNotification
   */
  constructor(child, onRequest, onNotification) {
    this.child = child;
    this.nextId = 1;
    /** @type {Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>} */
    this.pending = new Map();
    this.onRequest = onRequest;
    this.onNotification = onNotification;
    let buffer = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line !== "") this.handle(line);
        newline = buffer.indexOf("\n");
      }
    });
    child.on("close", () => {
      for (const { reject } of this.pending.values()) reject(new Error("Kiro CLI stopped."));
      this.pending.clear();
    });
  }

  /** @param {string} line */
  handle(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    if (typeof message !== "object" || message === null) return;
    if (message.method === undefined && message.id !== undefined) {
      const waiting = this.pending.get(message.id);
      if (!waiting) return;
      this.pending.delete(message.id);
      if (message.error) waiting.reject(new Error(String(message.error.message ?? "Kiro reported an error.")));
      else waiting.resolve(message.result);
      return;
    }
    if (typeof message.method === "string" && message.id !== undefined) {
      this.onRequest(message.method, message.params)
        .then((result) => this.send({ jsonrpc: "2.0", id: message.id, result }))
        .catch((error) => this.send({ jsonrpc: "2.0", id: message.id, error: { code: error?.code ?? -32603, message: String(error?.message ?? "Refused") } }));
      return;
    }
    if (typeof message.method === "string") this.onNotification(message.method, message.params);
  }

  send(message) {
    if (!this.child.stdin.destroyed) this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  /** @param {string} method @param {unknown} params */
  request(method, params) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.send({ jsonrpc: "2.0", id, method, params });
    });
  }

  /** @param {string} method @param {unknown} params */
  notify(method, params) {
    this.send({ jsonrpc: "2.0", method, params });
  }
}

// ---------------------------------------------------------------------------- Running a job

/** @type {{ cancel: () => void } | null} */
let activeJob = null;

/**
 * @param {Config} config
 * @param {{ id: string; title: string; prompt: string; briefing?: string; agents?: Array<{ handle: string; name: string }>; allowEdits: boolean; files: Array<{ name: string; kind: string; sizeBytes: number; url: string }> }} job
 */
async function runJob(config, job) {
  let outputLength = 0;
  let pendingOutput = "";
  /** @type {Array<{ kind: string; text: string }>} */
  let pendingActivity = [];
  let cancelRequested = false;

  const activity = (kind, text) => {
    pendingActivity.push({ kind, text: String(text).slice(0, 300) });
    void logActivity({ job: job.id, kind, text });
    say(`  [${kind}] ${text}`);
  };

  /** Send buffered output and activity. Returns whether the user pressed STOP in Loopless. */
  const sendNow = async (status, error) => {
    while (true) {
      const output = pendingOutput.slice(0, MAX_CHUNK);
      pendingOutput = pendingOutput.slice(output.length);
      const items = pendingActivity.slice(0, 20);
      pendingActivity = pendingActivity.slice(items.length);
      const last = pendingOutput === "" && pendingActivity.length === 0;
      const result = await api(config, `/api/companion/jobs/${job.id}`, { status: last ? status : null, output, activity: items, error: last ? error : null });
      if (result?.cancelRequested) cancelRequested = true;
      if (last) return cancelRequested;
    }
  };
  // Reports are sent one at a time, in order, so a late progress report can never arrive
  // after the final result.
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();
  /** @returns {Promise<boolean>} */
  const flush = (status = null, error = null) => {
    const next = queue.then(
      () => sendNow(status, error),
      () => sendNow(status, error),
    );
    queue = next.catch(() => {});
    return next;
  };

  say("");
  say("==================================================================");
  say(`New Kiro job: ${job.title}`);
  say("------------------------------------------------------------------");
  say(job.prompt);
  say("------------------------------------------------------------------");
  say(`Agents: ${job.agents?.length ? job.agents.map((item) => `${item.name} (@${item.handle})`).join(", ") : "Kiro's default agent"}`);
  say(`Files: ${job.files.length === 0 ? "none" : job.files.map((file) => file.name).join(", ")}`);
  say(`Kiro may: read the files above${job.allowEdits ? ", and create or change files in the job folder" : " (read only)"}.`);
  say("Kiro may NOT: run commands, use the web, or touch anything outside the job folder.");
  say("==================================================================");

  activity("info", `Received by ${config.deviceName}. Waiting for approval on this computer.`);
  await flush("awaiting_consent");

  const approved = await askYesNo("Allow Kiro to work on this job?", CONSENT_TIMEOUT_MS);
  if (!approved) {
    activity("permission", "You declined the job on this computer.");
    await flush("declined");
    return;
  }
  activity("permission", "You approved the job on this computer.");

  const folder = path.join(dataDir(), "jobs", job.id);
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  const taken = new Set();
  for (const file of job.files) {
    const response = await fetch(file.url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`Could not download ${file.name}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than 10 MB.`);
    const name = safeFileName(file.name, taken);
    await writeFile(path.join(folder, name), bytes);
    activity("info", `Copied ${name} into the job folder.`);
  }

  activity("info", "Starting Kiro CLI.");
  if (await flush("running")) {
    activity("info", "Stopped from Loopless before Kiro started.");
    await flush("cancelled");
    return;
  }

  const child = spawn("kiro-cli", ["acp", "--agent-engine=v3"], { cwd: folder, shell: false, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
  // Writing to a Kiro process that already exited raises EPIPE; the exit is handled below.
  child.stdin.on("error", () => {});
  let stderrTail = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => (stderrTail = (stderrTail + chunk).slice(-2000)));
  const exited = new Promise((resolve) => child.on("close", resolve));
  const spawnFailed = new Promise((_, reject) => child.on("error", (error) => reject(error)));
  const exitedEarly = exited.then(() => {
    throw new Error("Kiro CLI stopped unexpectedly.");
  });
  // Both settle after a normal finish too; that is expected and must not crash the companion.
  spawnFailed.catch(() => {});
  exitedEarly.catch(() => {});

  let sessionId = null;
  /** @type {NodeJS.Timeout | null} */
  let killTimer = null;

  const connection = new AcpConnection(
    /** @type {any} */ (child),
    async (method, params) => {
      if (method === "session/request_permission") {
        const toolCall = params?.toolCall ?? {};
        const title = String(toolCall.title ?? toolCall.kind ?? "an action").slice(0, 200);
        let { decision, reason } = decidePermission(toolCall, folder, job.allowEdits);
        if (decision === "ask") {
          say(`\nKiro asks to: ${title}`);
          say(`  (${reason})`);
          decision = (await askYesNo("Allow this one action?", ASK_TIMEOUT_MS)) ? "allow" : "deny";
          reason = decision === "allow" ? "You allowed it." : "You refused it.";
        }
        activity("permission", `${decision === "allow" ? "Allowed" : "Blocked"}: ${title}. ${reason}`);
        const optionId = chooseOption(params?.options, decision === "allow");
        return optionId ? { outcome: { outcome: "selected", optionId } } : { outcome: { outcome: "cancelled" } };
      }
      // The companion offers Kiro no file system or terminal of its own.
      throw Object.assign(new Error("Not supported by the Loopless companion."), { code: -32601 });
    },
    (method, params) => {
      if (method !== "session/update" && method !== "session/notification") return;
      const update = params?.update ?? {};
      if (update.sessionUpdate === "agent_message_chunk" && update.content?.type === "text" && typeof update.content.text === "string") {
        const room = MAX_OUTPUT_CHARS - outputLength;
        if (room > 0) {
          const text = update.content.text.slice(0, room);
          outputLength += text.length;
          pendingOutput += text;
          process.stdout.write(text);
        }
      } else if (update.sessionUpdate === "tool_call") {
        activity("tool", `Kiro: ${String(update.title ?? update.kind ?? "tool call").slice(0, 200)}`);
      } else if (update.sessionUpdate === "tool_call_update" && update.status === "failed") {
        activity("warning", `A Kiro step failed: ${String(update.title ?? update.toolCallId ?? "").slice(0, 200)}`);
      }
    },
  );

  const cancel = () => {
    if (sessionId && child.exitCode === null) connection.notify("session/cancel", { sessionId });
    killTimer ??= setTimeout(() => child.kill(), CANCEL_GRACE_MS);
  };
  activeJob = { cancel };

  const ticker = setInterval(() => {
    void flush()
      .then((stop) => {
        if (stop) {
          activity("info", "Stop pressed in Loopless. Asking Kiro to stop.");
          cancel();
        }
      })
      .catch(() => {
        // Temporary network problem: buffered text is sent on the next tick.
      });
  }, FLUSH_MS);
  const deadline = setTimeout(() => {
    activity("warning", "The job ran for 30 minutes, so the companion stopped it.");
    cancel();
  }, JOB_TIMEOUT_MS);

  let finalStatus = "failed";
  let finalError = null;
  try {
    const work = (async () => {
      await connection.request("initialize", {
        protocolVersion: 1,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
        clientInfo: { name: "loopless-companion", version: VERSION },
      });
      const session = await connection.request("session/new", { cwd: folder, mcpServers: [] });
      sessionId = session?.sessionId ?? null;
      if (!sessionId) throw new Error("Kiro did not start a session.");
      const names = [...taken];
      const role = typeof job.briefing === "string" && job.briefing.trim() !== "" ? `${job.briefing.slice(0, 12_000)}\n\nRequest:\n` : "";
      const text = `${role}${job.prompt}\n\n${names.length > 0 ? `The files for this task are in the current folder: ${names.join(", ")}.` : "No files were attached."} Work only inside the current folder.`;
      const blocks = [{ type: "text", text }];
      return connection.request("session/prompt", { sessionId, prompt: blocks, content: blocks });
    })();
    const result = await Promise.race([work, spawnFailed, exitedEarly]);
    const stopReason = result?.stopReason;
    if (stopReason === "cancelled" || cancelRequested) finalStatus = "cancelled";
    else if (stopReason === "refusal") {
      finalStatus = "failed";
      finalError = "Kiro declined this request.";
    } else {
      finalStatus = "succeeded";
      if (stopReason && stopReason !== "end_turn") activity("warning", `Kiro ended early (${String(stopReason)}). The answer may be incomplete.`);
    }
  } catch (error) {
    const err = /** @type {NodeJS.ErrnoException} */ (error);
    if (err?.code === "ENOENT") finalError = "Kiro CLI was not found on this computer. Install it, then restart the companion.";
    else if (/auth|sign.?in|log.?in/i.test(String(err?.message ?? "") + stderrTail)) finalError = 'Kiro CLI is not signed in. Run "kiro-cli login" on this computer.';
    else finalError = `Kiro stopped with an error: ${String(err?.message ?? err).slice(0, 300)}`;
    finalStatus = cancelRequested ? "cancelled" : "failed";
  } finally {
    clearInterval(ticker);
    clearTimeout(deadline);
    activeJob = null;
    if (!child.killed && child.exitCode === null) {
      child.stdin.end();
      killTimer ??= setTimeout(() => child.kill(), 2_000);
    }
  }

  activity(finalStatus === "succeeded" ? "info" : "warning", finalStatus === "succeeded" ? `Finished. Files Kiro made are in ${folder}` : `Ended: ${finalStatus}.`);
  await flush(finalStatus, finalError);
  say(`\nJob ${finalStatus}.${finalError ? ` ${finalError}` : ""}`);
}

// ---------------------------------------------------------------------------- Commands

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function argValue(args, name) {
  const index = args.indexOf(name);
  return index !== -1 ? args[index + 1] : undefined;
}

async function pair(args) {
  const code = args[0];
  const server = validateServer(argValue(args, "--server"));
  if (!code || !server) {
    say("Usage: node loopless-companion.mjs pair ABCD-EFGH --server https://your-loopless-site");
    say("The server must start with https:// (http:// is allowed only for localhost).");
    process.exitCode = 1;
    return;
  }
  const deviceName = (argValue(args, "--name") ?? hostname() ?? "My computer").slice(0, 60);
  const result = await api({ server }, "/api/companion/pair", { code, name: deviceName, companionVersion: VERSION });
  await saveConfig({ server, token: result.token, deviceName });
  say(`Connected "${deviceName}" to ${server}.`);
  say("Now run:  node loopless-companion.mjs start");
}

async function start() {
  const config = await loadConfig();
  if (!config) {
    say("This computer is not connected yet. In Loopless, open Local Kiro, create a connection code, then run the pair command it shows.");
    process.exitCode = 1;
    return;
  }
  say(`Loopless companion ${VERSION}`);
  say(`Connected to ${config.server} as "${config.deviceName}". Press Ctrl+C to stop.`);

  let kiro = await checkKiro();
  let kiroCheckedAt = Date.now();
  const describe = { ready: "Kiro CLI is ready.", not_installed: "Kiro CLI was not found. Install it and restart the companion.", signed_out: 'Kiro CLI is not signed in. Run "kiro-cli login".', error: "Kiro CLI did not respond." };
  say(describe[kiro.kiroStatus]);

  let stopping = false;
  process.on("SIGINT", () => {
    if (stopping) process.exit(130);
    stopping = true;
    say("\nStopping…");
    if (activeJob) activeJob.cancel();
    else process.exit(0);
  });

  const heartbeat = async () => {
    if (Date.now() - kiroCheckedAt > KIRO_RECHECK_MS && activeJob === null) {
      kiro = await checkKiro();
      kiroCheckedAt = Date.now();
    }
    await api(config, "/api/companion/heartbeat", { ...kiro, companionVersion: VERSION });
  };

  let lastHeartbeat = 0;
  let offlineNotice = false;
  while (!stopping) {
    try {
      if (Date.now() - lastHeartbeat >= HEARTBEAT_MS) {
        await heartbeat();
        lastHeartbeat = Date.now();
      }
      if (offlineNotice) {
        say("Connection to Loopless is back.");
        offlineNotice = false;
      }
      if (kiro.kiroStatus === "ready") {
        const { job } = await api(config, "/api/companion/jobs/claim", {});
        if (job) {
          try {
            await runJob(config, job);
          } catch (error) {
            say(`The job could not run: ${String(/** @type {Error} */ (error)?.message ?? error)}`);
            await api(config, `/api/companion/jobs/${job.id}`, { status: "failed", error: String(/** @type {Error} */ (error)?.message ?? error).slice(0, 500) }).catch(() => {});
          }
          kiro = await checkKiro();
          kiroCheckedAt = Date.now();
          lastHeartbeat = 0;
          continue;
        }
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        say("This computer was disconnected in Loopless. Pair it again to reconnect.");
        process.exitCode = 1;
        return;
      }
      if (!offlineNotice) {
        say(`Cannot reach Loopless right now (${String(/** @type {Error} */ (error)?.message ?? error)}). Retrying…`);
        offlineNotice = true;
      }
    }
    await sleep(POLL_MS);
  }
  if (rl) rl.close();
}

async function status() {
  const config = await loadConfig();
  say(config ? `Connected to ${config.server} as "${config.deviceName}".` : "Not connected to Loopless.");
  const kiro = await checkKiro();
  say(`Kiro CLI: ${kiro.kiroStatus}${kiro.kiroVersion ? ` (${kiro.kiroVersion})` : ""}`);
  say(`Settings and activity log: ${dataDir()}`);
}

async function forget() {
  await rm(configPath(), { force: true });
  say("This computer's Loopless connection was removed. Also click Disconnect in Loopless to revoke it there.");
}

async function main(argv) {
  const [command, ...args] = argv;
  if (command === "pair") return pair(args);
  if (command === "start" || command === undefined) return start();
  if (command === "status") return status();
  if (command === "forget") return forget();
  say("Commands: pair, start, status, forget");
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    say(`Error: ${String(error?.message ?? error)}`);
    process.exitCode = 1;
  });
}

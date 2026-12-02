# Feasibility check: installable Loopless (PWA) and local Kiro companion

**Status:** Approved by the project owner and implemented as version 1 (decisions D-053 to D-057). Kept as the record of the investigation.
**Date checked:** against kiro.dev documentation as published at the time of writing. Re-check before implementing, because Kiro CLI changes often.

---

## 1. Summary

| Question | Answer | Confidence |
|---|---|---|
| Can Loopless become an installable PWA? | Yes. Next.js supports a web manifest natively. A hand-written service worker needs no new package. | High |
| Does a PWA fit the approved documents? | Yes. It adds installability to the browser workspace (rules.md: "the browser application is the primary workspace"). It needs one new decision record and a CSP change. | High |
| Can a local program drive Kiro CLI? | Yes, through two documented interfaces: headless mode and ACP. | High |
| Non-interactive execution? | Yes: `kiro-cli chat --v3 --no-interactive`. | High |
| Custom agents and sub-agents? | Yes, both documented, including tool restrictions. | High |
| Cancellation? | Yes in ACP (`session/cancel`). Not documented for headless runs. | High for ACP |
| Can Kiro Crew take part? | Technically yes, but its HTTP paths are only partly documented. Not recommended for the first version. | Medium |
| Do Kiro terms allow it? | Kiro docs are silent. Kiro CLI is licensed under the AWS Customer Agreement. Needs your review. | Unknown |
| Does it conflict with approved documents? | Two conflicts, described in section 6. | High |

---

## 2. PWA (installable app)

### What it needs
1. **Web app manifest** via Next.js `src/app/manifest.ts`, a built-in feature. It sets the name, short name, icons, `display: "standalone"`, theme and background colours, and start URL `/tasks/new`.
2. **App icons** as PNG files (192 px, 512 px, and a maskable 512 px) in `public/`. They would be drawn from the existing Loopless mark.
3. **Service worker** as one hand-written file, `public/sw.js`, with no Workbox or other package. Caching rules:
   - Cache-first only for versioned static build files (`/_next/static/*`), icons, and one offline page.
   - **Never cache** signed-in pages, `/api/*`, `/auth/*`, server actions, or uploaded files. These hold private data. Caching them could show one person's data after another signs in on the same computer.
   - When offline, a page navigation shows a plain offline page. That page says what does not work offline.
4. **Safe updates**. A new service worker waits instead of taking over mid-task. Loopless shows "A new version is ready. Reload." Old caches are deleted by version name on activation.
5. **Connection status**. One small indicator shows Online or Offline (browser connection) and Server reachable or unreachable (the existing `/api/health`). The companion state from section 5 is shown separately.
6. **Security header changes** in `next.config.ts`: add `worker-src 'self'` and `manifest-src 'self'`. Also serve `sw.js` with `Cache-Control: no-cache` and `Service-Worker-Allowed: /`.

### What will not work offline
Creating, running or viewing tasks, files, settings, sign-in, and anything involving Kiro. Only the app shell and the offline page load. The offline page will say this plainly.

### Install support
- Chrome and Edge on Windows, macOS, Linux and Android: an install button in the address bar.
- Safari on macOS 14 or later: "Add to Dock".
- iOS Safari: Share, then "Add to Home Screen".
- Firefox desktop has no install option. The site works there as a normal tab.

---

## 3. What Kiro CLI officially supports

Sources: https://kiro.dev/docs/cli/headless/, https://kiro.dev/docs/cli/acp/, https://kiro.dev/docs/getting-started/authentication/, https://kiro.dev/docs/getting-started/installation/, https://kiro.dev/docs/reference/exit-codes/, https://kiro.dev/docs/custom-agents/

### 3.1 Two ways to run it from another program

**A. Headless mode**
- Command: `kiro-cli chat --v3 --no-interactive --output-format stream-json --agent <name> "<prompt>"`.
- Output is JSON Lines on stdout. A failed V3 run ends with a `runError` record.
- Exit codes: `0` success, `1` general failure, `3` required MCP server failed to start, `4` agent or mode unavailable.
- No input can be given mid-run. Any tool call that needs approval is **denied**. The only alternatives are pre-trusting tools (`--trust-tools`, `--trust-all-tools`) or allow rules.
- The docs say: "A trusted tool runs on any path it would ask about, outside the workspace too." That is too broad for Loopless.
- Cancelling a headless run is **not documented**.

**B. ACP (Agent Client Protocol)**
- Command: `kiro-cli acp --agent-engine=v3`. It speaks JSON-RPC 2.0 over stdin/stdout. No network port is opened.
- Methods: `initialize`, `session/new`, `session/prompt`, `session/cancel`, `session/load`, `session/set_mode`.
- Kiro asks the client for permission through `session/request_permission`. The companion can therefore approve or deny **each action** and show it to the user. This is the documented way to keep a human in control.
- Progress arrives as `session/update` notifications: message text, tool calls and tool-call updates. A turn ends when `session/prompt` returns.
- The docs explicitly invite this: "Any editor supporting ACP can integrate Kiro by spawning `kiro-cli acp`."

**Recommendation: use ACP.** It is the only documented interface with both per-action permission and cancellation.

### 3.2 Custom agents and sub-agents
- Agents are JSON or Markdown files in `~/.kiro/agents/` (global) or `.kiro/agents/` (project).
- `tools` limits which tools the agent can see. `excludedTools` removes tools. `permissions.rules` sets allow or deny per capability (`shell`, `fs_read`, `fs_write`, `subagent`, `mcp`) with `match` patterns.
- Sub-agents are supported. A parent agent needs `subagent/<name>` in `tools`.
- The companion would install one Loopless agent (for example `loopless-worker`) with:
  - no shell;
  - no web access unless the user turns it on;
  - file read and write limited to one per-task folder.
- **To test before relying on it:** whether `permissions.rules` `match` patterns limit file paths in the way the companion needs. The docs show command patterns (`npm *`) but I did not find a worked path example. Until that is confirmed, the companion itself denies any permission request that falls outside the task folder.

### 3.3 Authentication
- Each user runs `kiro-cli login` on their own computer and signs in with GitHub, Google, AWS Builder ID or their organisation. Kiro stores and uses those credentials itself.
- **The companion never reads, copies or sends Kiro credentials.** It only starts `kiro-cli` and talks to it over stdin/stdout. Loopless's server and browser never see them.
- `KIRO_API_KEY` requires a paid Kiro plan (Pro, Pro+, Pro Max or Power), and credits come from that account. Loopless will **not** use API keys. It relies on each user's own signed-in session.
- If the user is signed out, ACP returns an authentication-required error. The companion reports "Kiro is installed but not signed in."

### 3.4 Platform
- Windows 11 (PowerShell): `irm 'https://cli.kiro.dev/install.ps1' | iex`. Windows 10 is not listed.
- macOS and Linux are also supported.
- Note: `kiro-cli` is **not** installed on this PC today. Only the Kiro editor is.

### 3.5 Kiro IDE, Kiro Crew and Kiro CLI are different
- **Kiro IDE:** an editor. It has no documented interface for another app to submit tasks. Not used.
- **Kiro CLI:** the documented integration point (ACP and headless).
- **Kiro Crew:** a separate local personal agent with its own Gateway on `http://localhost:5476`. It has REST and WebSocket APIs (`dispatchAgentAsync`, `getTaskResult`) and a `kirocrew run` / `kirocrew run cancel` CLI.
  - The exact HTTP paths for chat and dispatch are **not documented**.
  - Crew also has its own memory, scheduler, permissions and messaging channels. Using it would add a second agent system with its own trust rules between Loopless and Kiro.
  - **Recommendation:** leave Crew out of the first version. Reconsider it once its dispatch API paths are documented.

---

## 4. Terms of use (needs your review)

- https://kiro.dev/license says Kiro IDE and Kiro CLI are licensed as "AWS Content" under the **AWS Customer Agreement** and the **AWS Intellectual Property License**.
- Kiro docs say nothing about whether a third-party product may start Kiro CLI for its users.
- The lowest-risk pattern is the one proposed here:
  - each user installs Kiro themselves;
  - each user signs in with their own account;
  - each user pays or uses their own credits;
  - the user runs it on their own computer through the documented ACP interface.

  No account is shared, and Loopless never holds Kiro credentials.
- **This is not legal confirmation.** Before a public launch, read the AWS Customer Agreement and AWS Service Terms, or ask AWS or Kiro support. A one-line question would settle it: "May a third-party app act as an ACP client to a user's own locally installed Kiro CLI?"
- Your personal Kiro account must **not** run tasks for other Loopless users.

---

## 5. Proposed companion design

### 5.1 How the pieces talk (follows architecture.md section 13)

```
Loopless (browser / PWA) ── HTTPS ──> Loopless server (Vercel + Supabase)
                                              ^
                                              | HTTPS, outbound only, from the user's computer
                                              |
                          Loopless Companion (runs on the user's computer)
                                              | stdin/stdout (no network port)
                                              v
                                    kiro-cli acp  (user's own Kiro login)
```

- The companion **opens no listening port**. It makes outbound HTTPS requests to Loopless to ask for approved jobs and to send back results.
- Other websites therefore have nothing on the user's computer to connect to. This covers your requirement "prevent unauthorised access from other websites" more strongly than a protected local port.
- It also avoids browser limits on websites calling `localhost`:
  - Chrome 142 and later shows a "Local Network Access" permission prompt.
  - Safari blocks such calls.
  - Firefox is not covered by the Chrome documentation I checked.

### 5.2 Pairing (explicit authorisation)
1. In Loopless Settings, the user clicks **Connect this computer**. Loopless shows an 8-character code that expires after 10 minutes.
2. The user enters the code in the companion.
3. The companion receives a device token.
   - Loopless stores only a hash of the token.
   - The companion stores the token with the OS credential store (Windows Credential Manager / DPAPI). Node.js has no built-in binding for this, which is open question 3 in section 8.
4. Settings lists each connected computer. It shows the last-seen time and a **Disconnect** button, which revokes the token immediately.

### 5.3 Running a task
1. The user approves a plan in Loopless. Only steps marked "Run on my computer with Kiro" become companion jobs.
2. The companion fetches the job and checks:
   - the device token;
   - the job's user and tenant;
   - the expiry;
   - that the job is approved.
3. **The companion asks the user in its own window**, separately from the browser (rules.md: browser permission does not authorise desktop actions). It shows the task text, the files involved and what Kiro may do. The user chooses Allow or Deny.
4. The companion creates a fresh task folder, copies in only the files attached to that task, and starts `kiro-cli acp`.
5. For every `session/request_permission`:
   - outside the task folder, or a shell or web request: denied automatically, and the denial is shown;
   - inside the policy: shown live, and approved per the user's setting (each action, or the whole task).
6. Progress and the final answer go back to Loopless as step output. Errors are mapped from ACP errors and exit codes to plain messages.
7. **Stop** in Loopless, or in the companion window, sends `session/cancel`. If Kiro has not stopped within 10 seconds, the companion ends the `kiro-cli` process.
8. Each action is written to a local activity log the user can open.

### 5.4 Status shown to each user (no fake AI)

| State | How Loopless knows | What the user sees |
|---|---|---|
| No companion | No paired device | "Kiro is not connected. Built-in agents still work." Kiro steps cannot be chosen. |
| Companion offline | Device last seen more than 60 s ago | "Your computer is offline. Kiro steps will wait or can be cancelled." |
| Kiro CLI not found | Companion reports it | "The companion cannot find Kiro CLI." Install steps are shown. |
| Kiro not signed in | ACP returns an auth error | "Open Kiro CLI and sign in." |
| Ready | Companion heartbeat within 60 s and Kiro check passed | "Kiro ready on <computer name>." |

The 4 existing built-in agents (CSV summary, CSV compare, text stats, JSON inspect) keep working with no companion.

---

## 6. Conflicts with approved documents

1. **Local listener vs outbound connection.** Your new request describes a "local connection" with the companion bound to a local interface. architecture.md section 13 and security.md section 9 say: prefer outbound, avoid network listeners, no local unauthenticated services. **Proposal:** keep the documented outbound design (section 5.1). It meets every security point in your request.
2. **"No terminal for ordinary installation"** (rules.md, architecture.md section 3.2, D-025). Kiro CLI installs with a PowerShell command and signs in with `kiro-cli login`, so Kiro setup involves a terminal.
   - The companion itself can be a normal installer.
   - Kiro CLI setup cannot be terminal-free, because Loopless must not install Kiro on the user's behalf.
   - **Proposal:** record an exception. Kiro is optional and set up by the user, with copy-paste steps.
3. **D-050 (no AI provider)** stays true. No hosted AI API is added. A new decision would add: "AI steps run only through the user's own local Kiro CLI, when connected."
4. **U-018 (desktop companion technology: TBD)** needs a decision (section 7, item C).

---

## 7. Decisions needed

| # | Decision | New dependency? | Effect on others |
|---|---|---|---|
| A | Make Loopless an installable PWA (manifest, icons, hand-written service worker, offline page, update prompt, connection indicator, CSP change). | None | Low. Static files only; private pages are never cached. |
| B | Companion connects **outbound** to Loopless. No local port. Pairing code plus revocable device token. | None | New database migration (devices, pairing codes, companion jobs) and new API routes. |
| C | Companion technology: **Node.js + TypeScript**, using only Node's built-in modules, packaged as one `.exe` with Node's built-in "single executable application" feature. A minimal companion window would be a terminal-style window first. A proper desktop window (Electron or Tauri) would be a later, separate approval. | None for version 1 | Lives in a new `companion/` folder in this repo. |
| D | Use **Kiro CLI over ACP** only. No headless `--trust-all-tools`, no API keys, no Kiro Crew in version 1. | Users install Kiro CLI themselves | — |
| E | Phase order: this is Phase 9 (Desktop Companion), which is the next phase in phase.md. | — | — |
| F | Terms: you check the AWS terms, or ask Kiro/AWS support, before public launch. | — | Blocks public release of the Kiro feature, not development. |

## 8. Open questions to test during implementation
1. Exact V3 `session/request_permission` payload fields, checked against a real `kiro-cli acp` run.
2. Whether `permissions.rules` `match` limits file paths.
3. Windows credential storage from a dependency-free Node program. Fallback: a token file readable only by the current user.
4. Behaviour when the user's Kiro credits run out (expect an error record; not documented).

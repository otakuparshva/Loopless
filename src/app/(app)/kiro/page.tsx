import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { Sprite } from "@/components/sprites";
import { getServerConfig } from "@/lib/env.server";
import { jobStatusLabel } from "@/modules/desktop-device/status";
import { getKiroOverview, listKiroJobs } from "@/modules/desktop-device/service.server";
import { listFiles } from "@/modules/file/service.server";
import { revokeDeviceAction } from "./actions";
import { KiroJobForm, PairingPanel } from "./forms";

export const metadata: Metadata = { title: "Local Kiro" };

const STATE_PILL: Record<string, string> = {
  ready: "pill pill-ok",
  not_connected: "pill",
  offline: "pill pill-bad",
  kiro_missing: "pill pill-warn",
  kiro_signed_out: "pill pill-warn",
  kiro_problem: "pill pill-warn",
};

async function serverOrigin(): Promise<string> {
  const configured = getServerConfig().appUrl;
  if (configured) return configured;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function KiroPage() {
  const [{ connection, devices }, jobs, files, origin] = await Promise.all([getKiroOverview(), listKiroJobs(30), listFiles(), serverOrigin()]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Local Kiro</h1>
          <p className="muted">Hand free-form work to Kiro CLI running on your own computer, with your own Kiro account.</p>
        </div>
        <span className={STATE_PILL[connection.state] ?? "pill"} role="status">
          {connection.label}
        </span>
      </div>

      <section className="hero" aria-labelledby="kiro-how">
        <div className="hero-art" aria-hidden="true">
          <Sprite name={connection.state === "ready" ? "frank" : "pumpkin"} size={64} />
          <Sprite name="ghost" size={48} />
        </div>
        <div>
          <p className="eyebrow">How it works</p>
          <h2 id="kiro-how">Your computer, your Kiro, your approval</h2>
          <p className="small muted" style={{ margin: 0 }}>
            {connection.detail} Loopless sends a job to the companion on your computer. The companion shows you the job and asks before Kiro starts. Kiro can only use the files you
            attach, inside a separate folder. It cannot run commands or browse the web. Loopless never sees your Kiro login.
          </p>
        </div>
      </section>

      {connection.canQueue ? (
        <section className="panel" aria-labelledby="new-job">
          <h2 id="new-job">New Kiro job</h2>
          {connection.state !== "ready" && (
            <div className="notice notice-warning" role="note">
              {connection.detail} You can still create a job. It waits until your computer is ready.
            </div>
          )}
          <KiroJobForm files={files.map((file) => ({ id: file.id, name: file.original_name, kind: file.kind }))} />
        </section>
      ) : null}

      <section className="panel" aria-labelledby="computers">
        <div className="panel-head">
          <h2 id="computers">Connected computers</h2>
        </div>
        {devices.length === 0 ? (
          <p className="muted small">No computer is connected yet. Follow the steps below.</p>
        ) : (
          <ul className="list">
            {devices.map((device) => {
              const online = device.online;
              return (
                <li key={device.id}>
                  <div className="grow">
                    <strong>{device.name}</strong>{" "}
                    <span className={online ? "pill pill-ok" : "pill pill-bad"}>{online ? "Online" : "Offline"}</span>
                    <div className="small muted">
                      Kiro:{" "}
                      {device.kiroStatus === "ready"
                        ? `ready${device.kiroVersion ? ` (${device.kiroVersion})` : ""}`
                        : device.kiroStatus === "not_installed"
                          ? "not found"
                          : device.kiroStatus === "signed_out"
                            ? "not signed in"
                            : "not checked yet"}
                      {" · "}Last seen {device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : "never"}
                    </div>
                  </div>
                  <form action={revokeDeviceAction}>
                    <input type="hidden" name="deviceId" value={device.id} />
                    <button type="submit" className="btn btn-danger btn-sm">
                      Disconnect {device.name}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel" aria-labelledby="setup">
        <h2 id="setup">Connect a computer</h2>
        <p className="small muted">Each person sets this up on their own computer. Your Kiro account only ever runs your own jobs.</p>
        <ol className="howto">
          <li>
            <strong>Install Node.js 22 or newer</strong> from <span className="mono">nodejs.org</span> (the LTS download).
          </li>
          <li>
            <strong>Install Kiro CLI</strong> and sign in. On Windows 11, open PowerShell and run these one at a time:
            <code className="cmd">{"irm 'https://cli.kiro.dev/install.ps1' | iex\nkiro-cli login"}</code>
            <span className="small muted">
              For macOS or Linux, follow <span className="mono">kiro.dev/docs/getting-started/installation</span>.
            </span>
          </li>
          <li>
            <strong>Download the Loopless companion:</strong>{" "}
            <a href="/companion/loopless-companion.mjs" download>
              loopless-companion.mjs
            </a>
            . Save it somewhere easy, such as your Documents folder.
          </li>
          <li>
            <strong>Create a connection code</strong> and run the command it shows from the folder where you saved the file.
            <PairingPanel origin={origin} />
          </li>
          <li>
            <strong>Start the companion</strong> whenever you want Kiro jobs to run:
            <code className="cmd">node loopless-companion.mjs start</code>
            Keep that window open. It shows each job and asks for your approval. Press Ctrl+C to stop it.
          </li>
        </ol>
        <p className="small muted" style={{ marginTop: "var(--space-4)" }}>
          Important: if you have told Kiro to trust tools automatically in your own Kiro settings, Kiro may not ask the companion for permission. Keep Kiro&apos;s default settings
          for the strongest protection.
        </p>
      </section>

      <section className="panel" aria-labelledby="jobs">
        <h2 id="jobs">Kiro jobs</h2>
        {jobs.length === 0 ? (
          <p className="muted small">No Kiro jobs yet.</p>
        ) : (
          <ul className="list">
            {jobs.map((job) => {
              const state = jobStatusLabel(job.status);
              return (
                <li key={job.id}>
                  <div className="grow">
                    <Link href={`/kiro/jobs/${job.id}`}>{job.title}</Link>
                    <div className="small muted">{new Date(job.created_at).toLocaleString()}</div>
                  </div>
                  <span className={`badge tone-${state.tone}`}>{state.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

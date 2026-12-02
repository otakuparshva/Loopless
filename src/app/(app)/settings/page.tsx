import type { Metadata } from "next";
import Link from "next/link";

import { createUserClient } from "@/lib/supabase/server";
import { getKiroConnection } from "@/modules/desktop-device/service.server";
import { requireAuth } from "@/modules/identity/auth.server";
import { aiStatus } from "@/modules/model-gateway/router";
import { SystemStatus } from "../../system-status";
import { clearMemoryAction, deleteMemoryAction } from "../actions";
import { MemoryForm, MfaSetup, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const context = await requireAuth();
  const supabase = await createUserClient();
  const [{ data: memory }, { data: factors }] = await Promise.all([
    supabase.from("memory_items").select("id, content, created_at").order("created_at", { ascending: false }),
    supabase.auth.mfa.listFactors(),
  ]);
  const notes = (memory ?? []) as Array<{ id: string; content: string; created_at: string }>;
  const mfaEnabled = (factors?.totp ?? []).some((factor) => factor.status === "verified");
  const ai = aiStatus();
  const kiro = await getKiroConnection();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Signed in as {context.email}.</p>
        </div>
      </div>

      <section className="panel" aria-labelledby="profile-heading">
        <h2 id="profile-heading" style={{ marginTop: 0 }}>
          Profile, appearance and memory
        </h2>
        <ProfileForm displayName={context.displayName ?? ""} theme={context.theme} memoryEnabled={context.memoryEnabled} />
      </section>

      <section className="panel" aria-labelledby="memory-heading">
        <h2 id="memory-heading" style={{ marginTop: 0 }}>
          Saved notes
        </h2>
        <p className="small muted">
          Notes are private to you. No agent reads them yet: they will be used once an AI model is connected.
        </p>
        {context.memoryEnabled ? <MemoryForm /> : <p>Turn on optional memory above to save notes.</p>}
        {notes.length > 0 && (
          <>
            <ul className="list" style={{ marginTop: "var(--space-4)" }}>
              {notes.map((note) => (
                <li key={note.id}>
                  <span className="grow">{note.content}</span>
                  <form action={deleteMemoryAction}>
                    <input type="hidden" name="memoryId" value={note.id} />
                    <button type="submit" className="btn btn-quiet">
                      Delete note
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={clearMemoryAction} style={{ marginTop: "var(--space-3)" }}>
              <button type="submit" className="btn btn-danger">
                Delete all {notes.length} notes
              </button>
            </form>
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="security-heading">
        <h2 id="security-heading" style={{ marginTop: 0 }}>
          Security
        </h2>
        <MfaSetup enabled={mfaEnabled} />
      </section>

      <section className="panel" aria-labelledby="connections-heading">
        <h2 id="connections-heading" style={{ marginTop: 0 }}>
          Connections
        </h2>
        <dl className="kv">
          <dt>AI model</dt>
          <dd>{ai.message}</dd>
          <dt>Local Kiro</dt>
          <dd>
            {kiro.label}. {kiro.detail} <Link href="/kiro">Manage Local Kiro</Link>
          </dd>
          <dt>Other tools</dt>
          <dd>No external tools are connected. Agents only read files you upload.</dd>
        </dl>
      </section>

      <section className="panel" aria-labelledby="system-heading">
        <h2 id="system-heading" style={{ marginTop: 0 }}>
          System status
        </h2>
        <SystemStatus />
      </section>
    </>
  );
}

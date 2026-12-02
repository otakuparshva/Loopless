"use client";

import { useActionState, useState, useTransition } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import {
  addMemoryAction,
  confirmMfaEnrolAction,
  saveProfileAction,
  startMfaEnrolAction,
  type FormState,
  type MfaEnrolState,
} from "../actions";

export function ProfileForm({ displayName, theme, memoryEnabled }: { displayName: string; theme: "dark" | "ashes"; memoryEnabled: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(saveProfileAction, null);
  return (
    <form action={action}>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="displayName">Display name (optional)</label>
        <input id="displayName" name="displayName" type="text" maxLength={80} defaultValue={displayName} />
      </div>
      <fieldset>
        <legend>Appearance</legend>
        <label className="check">
          <input type="radio" name="theme" value="dark" defaultChecked={theme === "dark"} />
          <span>Living Halloween World (dark)</span>
        </label>
        <label className="check">
          <input type="radio" name="theme" value="ashes" defaultChecked={theme === "ashes"} />
          <span>Ashes World (light)</span>
        </label>
      </fieldset>
      <fieldset>
        <legend>Optional memory</legend>
        <label className="check">
          <input type="checkbox" name="memoryEnabled" defaultChecked={memoryEnabled} />
          <span>
            Let Loopless keep notes I save about my preferences.
            <span className="hint" style={{ display: "block" }}>
              Off by default. Turning it off does not delete your task history and does not delete saved notes. Clear notes separately below.
            </span>
          </span>
        </label>
      </fieldset>
      <SubmitButton pendingLabel="Saving…">Save settings</SubmitButton>
    </form>
  );
}

export function MemoryForm() {
  const [state, action] = useActionState<FormState, FormData>(addMemoryAction, null);
  return (
    <form action={action}>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="memory-content">New note</label>
        <textarea id="memory-content" name="content" required maxLength={1000} style={{ minHeight: 80 }} placeholder="For example: Our financial year starts in April." />
      </div>
      <SubmitButton pendingLabel="Saving…" variant="default">
        Save note
      </SubmitButton>
    </form>
  );
}

export function MfaSetup({ enabled }: { enabled: boolean }) {
  const [enrolment, setEnrolment] = useState<MfaEnrolState>(null);
  const [pending, start] = useTransition();
  const [state, action] = useActionState<FormState, FormData>(confirmMfaEnrolAction, null);

  if (enabled || state?.ok) {
    return <p>Two-step verification is on. You will be asked for a code from your authenticator app when you sign in.</p>;
  }
  return (
    <div>
      <p>Add a second step to sign-in using an authenticator app. It is required for administrators.</p>
      {enrolment?.ok === false && <FormMessage state={enrolment} />}
      {!enrolment?.qrCode ? (
        <button type="button" className="btn" disabled={pending} onClick={() => start(async () => setEnrolment(await startMfaEnrolAction()))}>
          {pending ? "Starting…" : "Set up two-step verification"}
        </button>
      ) : (
        <form action={action}>
          <FormMessage state={state} />
          <p>Scan this code with your authenticator app, then enter the 6-digit code it shows.</p>
          {/* Supabase returns the QR code as an SVG data URL. Shown in an img element, scripts cannot run. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrolment.qrCode} alt="QR code for your authenticator app" width={180} height={180} style={{ background: "#fff", padding: 8, borderRadius: 6 }} />
          <p className="small">
            Cannot scan it? Enter this key instead: <span className="mono">{enrolment.secret}</span>
          </p>
          <input type="hidden" name="factorId" value={enrolment.factorId} />
          <div className="field">
            <label htmlFor="mfa-code">Verification code</label>
            <input id="mfa-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
          </div>
          <SubmitButton pendingLabel="Checking…">Turn on two-step verification</SubmitButton>
        </form>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";

import { GoogleButton } from "@/components/google-button";
import { FormMessage, SubmitButton } from "@/components/ui";
import { requestPasswordReset, signIn, signUp, updatePassword, verifyMfa, type FormState } from "./actions";

function OrDivider() {
  return (
    <p className="small muted" style={{ textAlign: "center", margin: "var(--space-4) 0" }}>
      or use your email
    </p>
  );
}

export function SignInForm({ next = "/tasks/new", notice = null }: { next?: string; notice?: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, null);
  return (
    <div>
      <h1>Sign in</h1>
      {notice && (
        <div className="notice notice-error" role="alert">
          {notice}
        </div>
      )}
      <GoogleButton next={next} />
      <OrDivider />
      <SignInEmailForm action={action} state={state} next={next} />
    </div>
  );
}

function SignInEmailForm({ action, state, next }: { action: (form: FormData) => void; state: FormState; next: string }) {
  return (
    <form action={action} noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <div className="btn-row">
        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        <Link href="/forgot-password">Forgot your password?</Link>
      </div>
      <p className="small muted" style={{ marginTop: "var(--space-6)" }}>
        New to Loopless? <Link href="/sign-up">Create an account</Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState<FormState, FormData>(signUp, null);
  return (
    <div>
      <h1>Create your account</h1>
      <GoogleButton />
      <OrDivider />
      <SignUpEmailForm action={action} state={state} />
    </div>
  );
}

function SignUpEmailForm({ action, state }: { action: (form: FormData) => void; state: FormState }) {
  return (
    <form action={action} noValidate>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required aria-describedby="password-hint" />
        <span id="password-hint" className="hint">At least 12 characters.</span>
      </div>
      <div className="field">
        <label htmlFor="confirmPassword">Repeat password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </div>
      <p className="small muted">
        By creating an account you agree that Loopless stores your account, tasks and files to provide the service, as described in the{" "}
        <Link href="/privacy">privacy notice</Link>.
      </p>
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
      <p className="small muted" style={{ marginTop: "var(--space-6)" }}>
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, null);
  return (
    <form action={action} noValidate>
      <h1>Reset your password</h1>
      <p className="muted">Enter your email and Loopless will send you a link to choose a new password.</p>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="btn-row">
        <SubmitButton pendingLabel="Sending…">Send reset link</SubmitButton>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, null);
  return (
    <form action={action} noValidate>
      <h1>Choose a new password</h1>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required aria-describedby="password-hint" />
        <span id="password-hint" className="hint">At least 12 characters. Other signed-in devices will be signed out.</span>
      </div>
      <div className="field">
        <label htmlFor="confirmPassword">Repeat new password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </div>
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}

export function MfaForm() {
  const [state, action] = useActionState<FormState, FormData>(verifyMfa, null);
  return (
    <form action={action} noValidate>
      <h1>Enter your verification code</h1>
      <p className="muted">Open your authenticator app and enter the 6-digit code for Loopless.</p>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="code">Verification code</label>
        <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
      </div>
      <SubmitButton pendingLabel="Checking…">Verify</SubmitButton>
    </form>
  );
}

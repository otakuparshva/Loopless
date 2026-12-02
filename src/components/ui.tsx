"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

import type { DisplayState } from "@/modules/task/state-machine";

/** Submit button that shows a pending label while its form is being processed. */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  disabled = false,
}: {
  children: ReactNode;
  pendingLabel: string;
  variant?: "primary" | "danger" | "default";
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const className = variant === "primary" ? "btn btn-primary" : variant === "danger" ? "btn btn-danger" : "btn";
  return (
    <button type="submit" className={className} disabled={pending || disabled} aria-disabled={pending || disabled}>
      {pending ? pendingLabel : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null | undefined }) {
  if (!state?.message) return null;
  return (
    <div className={`notice ${state.ok ? "notice-success" : "notice-error"}`} role={state.ok ? "status" : "alert"}>
      {state.message}
    </div>
  );
}

export function StatusBadge({ state }: { state: DisplayState }) {
  return <span className={`badge tone-${state.tone}`}>{state.label}</span>;
}

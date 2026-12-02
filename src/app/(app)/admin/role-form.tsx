"use client";

import { useActionState } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import { setDeveloperRoleAction, type FormState } from "../actions";

export function RoleForm() {
  const [state, action] = useActionState<FormState, FormData>(setDeveloperRoleAction, null);
  return (
    <form action={action}>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="role-email">Account email</label>
        <input id="role-email" name="email" type="email" required />
      </div>
      <fieldset>
        <legend>Change</legend>
        <label className="check">
          <input type="radio" name="grant" value="yes" defaultChecked />
          <span>Give the developer role</span>
        </label>
        <label className="check">
          <input type="radio" name="grant" value="no" />
          <span>Remove the developer role</span>
        </label>
      </fieldset>
      <SubmitButton pendingLabel="Saving…">Apply role change</SubmitButton>
      <p className="small muted" style={{ marginTop: "var(--space-3)" }}>
        Administrator rights cannot be granted from the application.
      </p>
    </form>
  );
}

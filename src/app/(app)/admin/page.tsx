import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin.server";
import { hasRole, requireAuth } from "@/modules/identity/auth.server";
import { RoleForm } from "./role-form";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  const context = await requireAuth();
  // Hidden URLs are not security: the server refuses non-admins here and in every admin action.
  if (!hasRole(context, "admin")) notFound();

  if (context.assurance !== "aal2") {
    return (
      <>
        <h1>Administration</h1>
        <div className="notice notice-warning" role="alert">
          Administration requires two-step verification. Set it up in Settings, then sign out and sign in again.
        </div>
      </>
    );
  }

  const admin = createAdminClient();
  const [users, tasks, activeTasks, audit, developers] = await Promise.all([
    admin.from("profiles").select("user_id", { count: "exact", head: true }),
    admin.from("tasks").select("id", { count: "exact", head: true }),
    admin.from("tasks").select("id", { count: "exact", head: true }).in("status", ["queued", "running", "cancellation_requested"]),
    admin.from("audit_events").select("id, action, actor_user_id, target_type, created_at").order("id", { ascending: false }).limit(50),
    admin.from("platform_roles").select("user_id, granted_at").eq("role", "developer"),
  ]);
  const events = (audit.data ?? []) as Array<{ id: number; action: string; actor_user_id: string | null; target_type: string | null; created_at: string }>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Administration</h1>
          <p className="muted">Platform-wide figures. Administrators do not see the contents of users&apos; tasks or files here.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <dl className="kv">
            <dt>Accounts</dt>
            <dd>{users.count ?? "Unknown"}</dd>
            <dt>Tasks</dt>
            <dd>{tasks.count ?? "Unknown"}</dd>
            <dt>Tasks in progress</dt>
            <dd>{activeTasks.count ?? "Unknown"}</dd>
            <dt>Developers</dt>
            <dd>{developers.data?.length ?? 0}</dd>
          </dl>
        </div>
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>Developer role</h2>
          <RoleForm />
        </div>
      </div>

      <h2>Recent security and activity events</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Event</th>
              <th scope="col">Account</th>
              <th scope="col">Object</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td>{new Date(event.created_at).toLocaleString()}</td>
                <td className="mono">{event.action}</td>
                <td className="mono">{event.actor_user_id?.slice(0, 8) ?? "system"}</td>
                <td>{event.target_type ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

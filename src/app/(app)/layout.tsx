import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { hasRole, requireAuth } from "@/modules/identity/auth.server";
import { displayState } from "@/modules/task/state-machine";
import { listTasks } from "@/modules/task/service.server";
import { signOut } from "../(auth)/actions";
import { NavLinks, RecentTasks } from "./nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const context = await requireAuth();
  const recent = (await listTasks(12)).map((task) => ({ id: task.id, title: task.title, label: displayState(task.status).label }));

  const items = [
    { href: "/tasks", label: "Task history" },
    { href: "/agents", label: "Agents" },
    { href: "/workflows", label: "Workflows" },
    { href: "/files", label: "Files" },
    { href: "/settings", label: "Settings" },
    ...(hasRole(context, "admin") ? [{ href: "/admin", label: "Administration" }] : []),
  ];

  const navigation = (
    <>
      <Link href="/tasks/new" className="btn btn-primary">
        Create new task
      </Link>
      <NavLinks items={items} />
      <div>
        <p className="nav-heading">Recent tasks</p>
        <RecentTasks tasks={recent} />
      </div>
      <div className="sidebar-foot">
        <p style={{ margin: "0 0 var(--space-2)", overflowWrap: "anywhere" }}>{context.displayName ?? context.email}</p>
        <form action={signOut}>
          <button type="submit" className="btn btn-quiet">
            Sign out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Sidebar">
        <Brand href="/tasks/new" />
        {navigation}
      </aside>
      <div>
        <details className="mobile-bar">
          <summary>
            <Brand href="/tasks/new" />
            <span className="btn">Menu</span>
          </summary>
          <div style={{ display: "grid", gap: "var(--space-4)", paddingBottom: "var(--space-4)" }}>{navigation}</div>
        </details>
        <main id="main" className="main">
          {children}
        </main>
      </div>
    </div>
  );
}

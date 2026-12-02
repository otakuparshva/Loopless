import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { Icon } from "@/components/icons";
import { Shell } from "@/components/shell";
import { hasRole, requireAuth } from "@/modules/identity/auth.server";
import { displayState } from "@/modules/task/state-machine";
import { listTasks } from "@/modules/task/service.server";
import { signOut } from "../(auth)/actions";
import { NavLinks, RecentTasks, type NavItem } from "./nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const context = await requireAuth();
  const [recentTasks, cookieStore] = await Promise.all([listTasks(8), cookies()]);
  const recent = recentTasks.map((task) => ({ id: task.id, title: task.title, label: displayState(task.status).label }));
  const theme = cookieStore.get("theme")?.value === "ashes" ? "ashes" : "dark";

  const items: NavItem[] = [
    { href: "/tasks/new", label: "New Task", icon: "plusCircle" },
    { href: "/tasks", label: "History", icon: "history" },
    { href: "/kiro", label: "Local Kiro", icon: "sparkle" },
    { href: "/plugins", label: "Plugins", icon: "workflow" },
    { href: "/workflows", label: "Workflows", icon: "workflow" },
    { href: "/agents", label: "Agents", icon: "bot" },
    { href: "/files", label: "Files", icon: "file" },
    { href: "/settings", label: "Settings", icon: "settings" },
    ...(hasRole(context, "admin") ? [{ href: "/admin", label: "Administration", icon: "shield" } satisfies NavItem] : []),
  ];

  return (
    <Shell
      theme={theme}
      brandHref="/tasks/new"
      nav={
        <>
          <NavLinks items={items} />
          <RecentTasks tasks={recent} />
        </>
      }
      footer={
        <div className="account">
          <span>
            <strong>{context.displayName ?? "Your workspace"}</strong>
            <span className="muted">{context.email}</span>
          </span>
          <form action={signOut}>
            <button type="submit" className="btn btn-quiet btn-sm" aria-label="Sign out">
              <Icon name="logOut" size={16} />
            </button>
          </form>
        </div>
      }
    >
      {children}
    </Shell>
  );
}

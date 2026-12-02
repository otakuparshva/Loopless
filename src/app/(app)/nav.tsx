"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName };

export function isActive(pathname: string, href: string): boolean {
  if (href === "/tasks") return pathname === "/tasks" || (pathname.startsWith("/tasks/") && pathname !== "/tasks/new");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {items.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
          <Icon name={item.icon} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function RecentTasks({ tasks }: { tasks: Array<{ id: string; title: string; label: string }> }) {
  const pathname = usePathname();
  if (tasks.length === 0) return null;
  return (
    <div>
      <p className="nav-heading">Recent tasks</p>
      <nav className="nav recent" aria-label="Recent tasks">
        {tasks.map((task) => (
          <Link key={task.id} href={`/tasks/${task.id}`} aria-current={pathname === `/tasks/${task.id}` ? "page" : undefined} title={`${task.title} (${task.label})`}>
            {task.title}
          </Link>
        ))}
      </nav>
    </div>
  );
}

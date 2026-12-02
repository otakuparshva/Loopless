"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };

export function NavLinks({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== "/tasks/new" && pathname.startsWith(`${item.href}/`));
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function RecentTasks({ tasks }: { tasks: Array<{ id: string; title: string; label: string }> }) {
  const pathname = usePathname();
  if (tasks.length === 0) return <p className="small muted" style={{ padding: "0 var(--space-3)" }}>No tasks yet.</p>;
  return (
    <nav className="nav recent" aria-label="Recent tasks">
      {tasks.map((task) => (
        <Link key={task.id} href={`/tasks/${task.id}`} aria-current={pathname === `/tasks/${task.id}` ? "page" : undefined} title={`${task.title} (${task.label})`}>
          {task.title}
        </Link>
      ))}
    </nav>
  );
}

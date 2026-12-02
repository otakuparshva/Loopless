import type { Metadata } from "next";
import Link from "next/link";

import { Sprite } from "@/components/sprites";
import { StatusBadge } from "@/components/ui";
import { displayState } from "@/modules/task/state-machine";
import { listTasks } from "@/modules/task/service.server";

export const metadata: Metadata = { title: "Task history" };

export default async function TasksPage() {
  const tasks = await listTasks(100);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Task history</h1>
          <p className="muted">Every task you have created, newest first. Open one to see its plan, results and downloads.</p>
        </div>
        <Link href="/tasks/new" className="btn btn-primary">
          New task
        </Link>
      </div>
      {tasks.length === 0 ? (
        <div className="panel empty">
          <Sprite name="frank" size={56} />
          <h2>No tasks yet</h2>
          <p>Completed, failed and stopped tasks appear here so you can look at results and download them at any time.</p>
          <Link href="/tasks/new" className="btn btn-primary">
            Start a task
          </Link>
        </div>
      ) : (
        <section className="panel" aria-label="Tasks">
          <ul className="list">
            {tasks.map((task) => (
              <li key={task.id}>
                <div className="grow">
                  <Link href={`/tasks/${task.id}`}>{task.title}</Link>
                  <div className="small muted">{new Date(task.created_at).toLocaleString()}</div>
                </div>
                <StatusBadge state={displayState(task.status)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

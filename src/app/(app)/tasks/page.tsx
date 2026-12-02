import type { Metadata } from "next";
import Link from "next/link";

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
          <p className="muted">Every task you have created, newest first.</p>
        </div>
        <Link href="/tasks/new" className="btn btn-primary">
          Create new task
        </Link>
      </div>
      {tasks.length === 0 ? (
        <div className="panel">
          <p>You have not created a task yet.</p>
          <Link href="/tasks/new">Create your first task</Link>
        </div>
      ) : (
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
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectsApi, tasksApi } from "@/lib/services";
import { TaskPriority, TaskStatus, type TaskResponse } from "@/types/api";
import { Button, ErrorBox, inputClass } from "@/components/ui";
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  TaskDialog,
} from "@/components/task-dialog";

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: "bg-slate-100 text-slate-700",
  [TaskPriority.MEDIUM]: "bg-amber-100 text-amber-800",
  [TaskPriority.HIGH]: "bg-red-100 text-red-700",
};

type DialogState = { task: TaskResponse | null; status: TaskStatus } | null;
const PAGE_SIZE = 5;
export default function ProjectBoardPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = Number(params.projectId);

  const [searchTerm, setSearchTerm] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [dialog, setDialog] = useState<DialogState>(null);

  const project = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.get(projectId),
    enabled: Number.isInteger(projectId),
  });

  if (!Number.isInteger(projectId)) {
    return <p className="text-sm text-red-600">Invalid project id.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/projects"
            className="text-sm text-indigo-600 hover:underline"
          >
            ← All projects
          </Link>
          <h1 className="text-2xl font-semibold">
            {project.data?.projectName ?? "Project"}
          </h1>
          {project.data?.description && (
            <p className="text-sm text-slate-500">{project.data.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by priority"
            className={`${inputClass} w-auto`}
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority | "")}
          >
            <option value="">All priorities</option>
            {Object.values(TaskPriority).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
          <Button
            onClick={() => setDialog({ task: null, status: TaskStatus.TODO })}
          >
            New task
          </Button>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchTerm.trim());
        }}
      >
        <input
          type="search"
          aria-label="Search tasks by title"
          placeholder="Search tasks..."
          maxLength={100}
          className={`${inputClass} w-full`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Button type="submit">Search</Button>
      </form>
      <div className="grid gap-4 md:grid-cols-3">
        {Object.values(TaskStatus).map((status) => (
          <Column
            key={`${projectId}-${status}-${priority}-${search}`}
            projectId={projectId}
            status={status}
            priority={priority}
            onAdd={() => setDialog({ task: null, status })}
            onEdit={(task) => setDialog({ task, status: task.status })}
            search={search}
          />
        ))}
      </div>

      {dialog && (
        <TaskDialog
          key={dialog.task?.id ?? "new"}
          projectId={projectId}
          task={dialog.task}
          defaultStatus={dialog.status}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function Column({
  projectId,
  status,
  priority,
  onAdd,
  onEdit,
  search,
}: {
  projectId: number;
  status: TaskStatus;
  priority: TaskPriority | "";
  onAdd: () => void;
  onEdit: (t: TaskResponse) => void;
  search: string;
}) {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useQuery({
    queryKey: ["tasks", projectId, status, priority, search, page],
    queryFn: () =>
      tasksApi.list(projectId, {
        status,
        priority: priority || undefined,
        search: search || undefined,
        page,
        limit: PAGE_SIZE,
      }),
  });

  return (
    <section className="rounded-lg bg-slate-100 p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">
          {STATUS_LABEL[status]}{" "}
          <span className="font-normal text-slate-500">
            ({data?.total ?? 0})
          </span>
        </h2>
        <button
          onClick={onAdd}
          aria-label={`Add task to ${STATUS_LABEL[status]}`}
          className="rounded px-2 text-lg leading-none text-slate-500 hover:bg-slate-200"
        >
          +
        </button>
      </div>

      <div className="space-y-2">
        <ErrorBox error={error} />
        {isLoading && (
          <div className="h-20 animate-pulse rounded-md bg-slate-200" />
        )}
        {data?.tasks.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">No tasks</p>
        )}
        {data?.tasks.map((t) => (
          <TaskCard
            key={t.id}
            task={t}
            projectId={projectId}
            onEdit={() => onEdit(t)}
          />
        ))}
      </div>

      {data && (data.total > PAGE_SIZE || page > 1) && (
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>

          <span className="text-xs text-slate-600">
            Page {page} of {Math.max(1, Math.ceil(data.total / PAGE_SIZE))}
          </span>

          <Button
            type="button"
            variant="secondary"
            disabled={page * PAGE_SIZE >= data.total}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </section>
  );
}

function TaskCard({
  task,
  projectId,
  onEdit,
}: {
  task: TaskResponse;
  projectId: number;
  onEdit: () => void;
}) {
  const qc = useQueryClient();
  const refresh = () =>
    qc.invalidateQueries({ queryKey: ["tasks", projectId] });

  const changeStatus = useMutation({
    mutationFn: (s: TaskStatus) =>
      tasksApi.update(projectId, task.id, { taskStatus: s }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: () => tasksApi.remove(projectId, task.id),
    onSuccess: refresh,
  });

  return (
    <article className="space-y-2 rounded-md border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium">{task.title}</h3>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${PRIORITY_STYLE[task.priority]}`}
        >
          {PRIORITY_LABEL[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="line-clamp-2 text-xs text-slate-500">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap gap-x-3 text-xs text-slate-500">
        {task.dueDate && <span>Due {task.dueDate.slice(0, 10)}</span>}
        {task.assignee && <span>Email:{task.assignee.email}</span>}
      </div>

      <ErrorBox error={changeStatus.error ?? remove.error} />

      <div className="flex items-center justify-between gap-2">
        <select
          aria-label="Change status"
          className="rounded border border-slate-300 bg-white px-1 py-1 text-xs"
          value={task.status}
          disabled={changeStatus.isPending}
          onChange={(e) => changeStatus.mutate(e.target.value as TaskStatus)}
        >
          {Object.values(TaskStatus).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            className="px-2 py-1 text-xs"
            onClick={onEdit}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            className="px-2 py-1 text-xs text-red-600"
            disabled={remove.isPending}
            onClick={() =>
              confirm(`Delete "${task.title}"?`) && remove.mutate()
            }
          >
            Delete
          </Button>
        </div>
      </div>
    </article>
  );
}

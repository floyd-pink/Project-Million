"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { tasksApi } from "@/lib/services";
import { TaskStatus } from "@/types/api";
import { Button, ErrorBox, inputClass } from "@/components/ui";

const PAGE_SIZE = 20;

const statusLabels: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: "To do",
  [TaskStatus.IN_PROGRESS]: "In progress",
  [TaskStatus.DONE]: "Done",
};

export default function TasksPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, ready } = useAuth();
  const [page, setPage] = useState(1);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    null,
  );

  const [searchTerm, setSearchTerm] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  const assignedProjects = useQuery({
    queryKey: ["assigned-projects"],
    queryFn: tasksApi.assignedProjects,
    enabled: ready && !!user,
  });
  const assignedTasks = useQuery({
    queryKey: ["assigned-tasks", selectedProjectId, page, search],
    queryFn: () =>
      tasksApi.assigned({
        projectId: selectedProjectId ?? undefined,
        page,
        search: search || undefined,
        limit: PAGE_SIZE,
      }),
    enabled: ready && !!user,
  });

  const changeStatus = useMutation({
    mutationFn: ({
      projectId,
      taskId,
      status,
    }: {
      projectId: number;
      taskId: number;
      status: TaskStatus;
    }) => tasksApi.update(projectId, taskId, { taskStatus: status }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assigned-tasks"] }),
  });

  if (!ready || !user) {
    return <main className="p-6">Loading...</main>;
  }

  const result = assignedTasks.data;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Tasks assigned to me</h1>

      <ErrorBox error={assignedTasks.error ?? changeStatus.error} />

      {assignedTasks.isPending && <p>Loading tasks...</p>}

      {result?.tasks.length === 0 && (
        <p className="text-slate-500">No tasks are assigned to you.</p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(searchTerm.trim());
          setPage(1);
        }}
        className="flex gap-2"
      >
        <input
          type="search"
          aria-label="Search assigned tasks by title"
          placeholder="Search my task titles"
          maxLength={100}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className={inputClass}
        />
        <Button type="submit">Search</Button>
      </form>
      <nav
        aria-label="Filter assigned tasks by project"
        className="flex gap-2 overflow-x-auto whitespace-nowrap pb-2"
      >
        {[
          { projectId: null, projectName: "All projects" },
          ...(assignedProjects.data ?? []),
        ].map((project) => (
          <button
            key={project.projectId ?? "all"}
            type="button"
            aria-pressed={selectedProjectId === project.projectId}
            onClick={() => {
              setSelectedProjectId(project.projectId);
              setPage(1);
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${
              selectedProjectId === project.projectId
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {project.projectName}
          </button>
        ))}
      </nav>
      <div className="space-y-3">
        {result?.tasks.map((task) => (
          <article
            key={task.id}
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">{task.title}</h2>
                <p className="text-sm text-slate-500">
                  Project: {task.projectName}
                </p>
                {task.description && (
                  <p className="mt-2 text-sm">{task.description}</p>
                )}
                <p className="mt-2 text-xs text-slate-500">
                  Priority: {task.priority}
                  {task.dueDate && ` · Due: ${task.dueDate.slice(0, 10)}`}
                </p>
              </div>

              <select
                aria-label={`Status for ${task.title}`}
                value={task.status}
                disabled={changeStatus.isPending}
                onChange={(event) =>
                  changeStatus.mutate({
                    projectId: task.projectId,
                    taskId: task.id,
                    status: event.target.value as TaskStatus,
                  })
                }
                className="rounded border border-slate-300 p-2 text-sm"
              >
                {Object.values(TaskStatus).map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </div>
          </article>
        ))}
      </div>

      {result && result.total > PAGE_SIZE && (
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>
          <span className="text-sm">Page {page}</span>
          <Button
            variant="secondary"
            disabled={page * PAGE_SIZE >= result.total}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </main>
  );
}

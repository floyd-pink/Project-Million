"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "@/lib/services";
import { fromProject, type UiProject } from "@/lib/mappers";
import { Button, ErrorBox } from "@/components/ui";
import { ProjectDialog } from "@/components/project-dialog";

export default function ProjectsPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState<{ project: UiProject | null } | null>(
    null,
  );

  const { data, isLoading, error } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await projectsApi.list()).map(fromProject),
  });

  const remove = useMutation({
    mutationFn: (id: number) => projectsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });

  function onDelete(p: UiProject) {
    if (
      confirm(`Delete "${p.name}" and all its tasks? This cannot be undone.`)
    ) {
      remove.mutate(p.id);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your projects</h1>
        <Button onClick={() => setDialog({ project: null })}>
          New project
        </Button>
      </div>

      <ErrorBox error={error ?? remove.error} />

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-lg bg-slate-200"
            />
          ))}
        </div>
      )}

      {data && data.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No projects yet. Create your first one.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
          >
            <Link href={`/projects/${p.id}`} className="block">
              <h2 className="font-semibold hover:text-indigo-600">{p.name}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                {p.description || "No description"}
              </p>
            </Link>
            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setDialog({ project: p })}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                disabled={remove.isPending}
                onClick={() => onDelete(p)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>

      {dialog && (
        <ProjectDialog
          project={dialog.project}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

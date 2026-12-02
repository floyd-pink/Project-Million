"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { projectsApi } from "@/lib/services";
import type { UiProject } from "@/lib/mappers";
import { Button, ErrorBox, Field, Modal, inputClass } from "./ui";

// The backend does not validate length on create, so enforce 100/250 here.
const schema = z.object({
  projectName: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Max 100 characters"),
  description: z.string().max(250, "Max 250 characters"),
});
type FormValues = z.infer<typeof schema>;

export function ProjectDialog({
  project,
  onClose,
}: {
  project?: UiProject | null; 
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      projectName: project?.name ?? "",
      description: project?.description ?? "",
    },
  });

  const save = useMutation({
    mutationFn: (v: FormValues) =>
      project
        ? projectsApi.update(project.id, {
            projectName: v.projectName,
            description: v.description || null,
          })
        : projectsApi.create({
            projectName: v.projectName,
            ...(v.description ? { description: v.description } : {}),
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      if (project) qc.invalidateQueries({ queryKey: ["project", project.id] });
      onClose();
    },
    onError: setError,
  });

  return (
    <Modal title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form
        onSubmit={handleSubmit((v) => {
          setError(null);
          save.mutate(v);
        })}
        className="space-y-4"
      >
        <ErrorBox error={error} />
        <Field label="Project name" error={errors.projectName?.message}>
          <input
            autoFocus
            className={inputClass}
            {...register("projectName")}
          />
        </Field>
        <Field
          label="Description (optional)"
          error={errors.description?.message}
        >
          <textarea
            rows={3}
            className={inputClass}
            {...register("description")}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

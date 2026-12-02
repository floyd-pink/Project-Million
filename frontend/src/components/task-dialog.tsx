"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { tasksApi } from "@/lib/services";
import { TaskPriority, TaskStatus, type TaskResponse } from "@/types/api";
import { Button, ErrorBox, Field, Modal, inputClass } from "./ui";

export const STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: "To do",
  [TaskStatus.IN_PROGRESS]: "In progress",
  [TaskStatus.DONE]: "Done",
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: "Low",
  [TaskPriority.MEDIUM]: "Medium",
  [TaskPriority.HIGH]: "High",
};

const schema = z.object({
  taskName: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(255, "Max 255 characters"),
  taskDescription: z.string().max(5000, "Max 5000 characters"),
  taskPriority: z.enum(TaskPriority),
  taskStatus: z.enum(TaskStatus),
  assigneeEmail: z.union([z.literal(""), z.email("Enter a valid email")]),
  dueDate: z.string(),
});
type FormValues = z.infer<typeof schema>;

export function TaskDialog({
  projectId,
  task,
  defaultStatus = TaskStatus.TODO,
  onClose,
}: {
  projectId: number;
  task?: TaskResponse | null; 
  defaultStatus?: TaskStatus;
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
      taskName: task?.title ?? "",
      taskDescription: task?.description ?? "",
      taskPriority: task?.priority ?? TaskPriority.LOW,
      taskStatus: task?.status ?? defaultStatus,
      assigneeEmail: task?.assignee?.email ?? "",
      dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : "",
    },
  });

  const save = useMutation({
    mutationFn: (v: FormValues) =>
      task
        ? tasksApi.update(projectId, task.id, {
            taskName: v.taskName,
            taskDescription: v.taskDescription || null,
            taskPriority: v.taskPriority,
            taskStatus: v.taskStatus,
            assigneeEmail: v.assigneeEmail || null,
            dueDate: v.dueDate || null,
          })
        : tasksApi.create(projectId, {
            taskName: v.taskName,
            taskPriority: v.taskPriority,
            ...(v.taskDescription
              ? { taskDescription: v.taskDescription }
              : {}),
            ...(v.assigneeEmail ? { assigneeEmail: v.assigneeEmail } : {}),
            ...(v.dueDate ? { dueDate: v.dueDate } : {}),
          }),
    onSuccess: async (created, v) => {

      if (!task && v.taskStatus !== TaskStatus.TODO) {
        await tasksApi.update(projectId, created.id, {
          taskStatus: v.taskStatus,
        });
      }
      qc.invalidateQueries({ queryKey: ["tasks", projectId] });
      onClose();
    },
    onError: setError,
  });

  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form
        onSubmit={handleSubmit((v) => {
          setError(null);
          save.mutate(v);
        })}
        className="space-y-4"
      >
        <ErrorBox error={error} />
        <Field label="Title" error={errors.taskName?.message}>
          <input autoFocus className={inputClass} {...register("taskName")} />
        </Field>
        <Field
          label="Description (optional)"
          error={errors.taskDescription?.message}
        >
          <textarea
            rows={3}
            className={inputClass}
            {...register("taskDescription")}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">
            <select className={inputClass} {...register("taskPriority")}>
              {Object.values(TaskPriority).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select className={inputClass} {...register("taskStatus")}>
              {Object.values(TaskStatus).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label="Assignee email (optional)"
          error={errors.assigneeEmail?.message}
        >
          <input
            type="email"
            className={inputClass}
            {...register("assigneeEmail")}
          />
        </Field>
        <Field label="Due date (optional)" error={errors.dueDate?.message}>
          <input type="date" className={inputClass} {...register("dueDate")} />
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

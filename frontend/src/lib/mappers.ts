import type { ProjectResponse, ProjectSummary } from "@/types/api";

export interface UiProject {
  id: number;
  name: string;
  description: string | null;
}

export const fromProject = (p: ProjectResponse): UiProject => ({
  id: p.projectId,
  name: p.projectName,
  description: p.description,
});

export const fromSummary = (p: ProjectSummary): UiProject => ({
  id: p.id,
  name: p.name,
  description: p.description ?? null,
});

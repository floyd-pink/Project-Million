import { api, toQuery } from "./api-client";
import {
  ApiRoutes,
  type AssignedProjectOption,
  type CreateProjectRequest,
  type CreateTaskRequest,
  type DeleteProjectResponse,
  type DeleteTaskResponse,
  type GetAssignedTasksQuery,
  type GetAssignedTasksResponse,
  type GetProjectsResponse,
  type GetTasksQuery,
  type GetTasksResponse,
  type LoginRequest,
  type LoginResponse,
  type ProjectMutationResponse,
  type ProjectResponse,
  type RegisterRequest,
  type RegisterResponse,
  type TaskResponse,
  type UpdateProjectRequest,
  type UpdateTaskRequest,
} from "@/types/api";

const json = (body: unknown) => JSON.stringify(body);

export const authApi = {
  register: (b: RegisterRequest) =>
    api<RegisterResponse>(ApiRoutes.auth.register, {
      method: "POST",
      body: json(b),
    }),
  login: (b: LoginRequest) =>
    api<LoginResponse>(ApiRoutes.auth.login, { method: "POST", body: json(b) }),
};

export const projectsApi = {
  list: () => api<GetProjectsResponse>(ApiRoutes.projects.mine),
  get: (id: number) => api<ProjectResponse>(ApiRoutes.projects.byId(id)),
  create: (b: CreateProjectRequest) =>
    api<ProjectMutationResponse>(ApiRoutes.projects.create, {
      method: "POST",
      body: json(b),
    }),
  update: (id: number, b: UpdateProjectRequest) =>
    api<ProjectMutationResponse>(ApiRoutes.projects.byId(id), {
      method: "PATCH",
      body: json(b),
    }),
  remove: (id: number) =>
    api<DeleteProjectResponse>(ApiRoutes.projects.byId(id), {
      method: "DELETE",
    }),
};

export const tasksApi = {
  list: (projectId: number, q: GetTasksQuery = {}) =>
    api<GetTasksResponse>(ApiRoutes.tasks.forProject(projectId) + toQuery(q)),
  create: (projectId: number, b: CreateTaskRequest) =>
    api<TaskResponse>(ApiRoutes.tasks.forProject(projectId), {
      method: "POST",
      body: json(b),
    }),
  update: (projectId: number, taskId: number, b: UpdateTaskRequest) =>
    api<TaskResponse>(ApiRoutes.tasks.byId(projectId, taskId), {
      method: "PATCH",
      body: json(b),
    }),
  remove: (projectId: number, taskId: number) =>
    api<DeleteTaskResponse>(ApiRoutes.tasks.byId(projectId, taskId), {
      method: "DELETE",
    }),
  assigned: (query: GetAssignedTasksQuery = {}) =>
    api<GetAssignedTasksResponse>(
      ApiRoutes.tasks.assignedToMe + toQuery(query),
    ),
  assignedProjects: () =>
    api<AssignedProjectOption[]>(ApiRoutes.tasks.assignedProjects),
};

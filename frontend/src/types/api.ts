export enum UserRole {
  ADMIN = "ADMIN",
  USER = "USER",
}

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
}

export enum TaskPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
}

export interface PublicUser extends AuthUser {
  id: number;
  createdAt: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterResponse {
  user: PublicUser;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

/* ---------- Projects ---------- */

export interface CreateProjectRequest {
  projectName: string;
  description?: string;
}

export interface UpdateProjectRequest {
  projectName?: string;
  description?: string | null;
}

export interface ProjectResponse {
  projectId: number;
  projectName: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export type GetProjectsResponse = ProjectResponse[];

export interface ProjectSummary {
  id: number;
  name: string;
  description?: string | null;
  owner: number;
}

export interface ProjectMutationResponse {
  project: ProjectSummary;
}

export interface DeleteProjectResponse {
  message: string;
  projectId: number;
}

export interface TaskAssignee {
  id: number;
  email: string;
}

export interface CreateTaskRequest {
  taskName: string;
  taskDescription?: string;
  taskPriority?: TaskPriority;
  assigneeEmail?: string;
  dueDate?: string;
}

export interface UpdateTaskRequest {
  taskName?: string;
  taskDescription?: string | null;
  taskPriority?: TaskPriority;
  taskStatus?: TaskStatus;
  assigneeEmail?: string | null;
  dueDate?: string | null;
}

export interface GetTasksQuery {
  status?: TaskStatus;
  priority?: TaskPriority;
  page?: number;
  limit?: number;
  search?: string;
}

export interface TaskResponse {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  projectId: number;
  assignee: TaskAssignee | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetTasksResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  limit: number;
}
export interface AssignedTaskResponse extends TaskResponse {
  projectName: string;
}

export interface GetAssignedTasksResponse {
  tasks: AssignedTaskResponse[];
  total: number;
  page: number;
  limit: number;
}
export interface DeleteTaskResponse {
  message: string;
  taskId: number;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}
export interface AssignedProjectOption {
  projectId: number;
  projectName: string;
}

export interface GetAssignedTasksQuery extends GetTasksQuery {
  projectId?: number;
}
export const ApiRoutes = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
  },
  projects: {
    create: "/projects",
    mine: "/projects/my-projects",
    byId: (projectId: number) => `/projects/${projectId}`,
  },
  tasks: {
    forProject: (projectId: number) => `/tasks/project/${projectId}`,
    byId: (projectId: number, taskId: number) =>
      `/tasks/project/${projectId}/${taskId}`,
    assignedToMe: "/tasks/assigned-to-me",
    assignedProjects: "/tasks/assigned-projects",
  },
} as const;

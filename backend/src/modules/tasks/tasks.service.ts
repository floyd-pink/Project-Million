import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Project } from '../projects/entities/project.entity.js';
import { TaskEntity } from './entities/tasks.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { CreateTaskDto } from '../tasks/dto/tasks.dto.js';
import {
  GetTasksQueryDto,
  GetAssignedTasksQueryDto,
} from './dto/get-tasks-query.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly taskRepository: Repository<TaskEntity>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  private async findProjectById(
    projectId: number,
    userId: number,
  ): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { projectId, owner: { id: userId } },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  private async findAssignedByEmail(assigneeEmail: string) {
    const assignee = await this.userRepository.findOne({
      where: { email: assigneeEmail.trim().toLowerCase() },
    });
    if (!assignee) {
      throw new NotFoundException('Assignee not found');
    }
    return assignee;
  }
  private async findTaskById(
    projectId: number,
    taskId: number,
  ): Promise<TaskEntity> {
    const task = await this.taskRepository.findOne({
      where: {
        id: taskId,
        project: { projectId },
      },
      relations: { assignee: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }
  private toTaskResponse(task: TaskEntity, projectId: number) {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      projectId: projectId,
      assignee: task.assignee
        ? { id: task.assignee.id, email: task.assignee.email }
        : null,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }
  async createTask(payload: CreateTaskDto, projectId: number, userId: number) {
    const { taskName, taskDescription, taskPriority, assigneeEmail, dueDate } =
      payload;

    const project = await this.findProjectById(projectId, userId);

    const assignee = assigneeEmail
      ? await this.findAssignedByEmail(assigneeEmail)
      : null;

    const newTask = this.taskRepository.create({
      title: taskName,
      description: taskDescription ?? null,
      priority: taskPriority,
      dueDate: dueDate ?? null,
      project,
      assignee,
    });
    const saved = await this.taskRepository.save(newTask);
    return this.toTaskResponse({ ...saved, assignee }, project.projectId);
  }

  async getTasks(projectId: number, userId: number, query: GetTasksQueryDto) {
    const ownedProject = await this.projectRepository.findOne({
      where: { projectId, owner: { id: userId } },
    });

    if (!ownedProject) {
      const assignedTask = await this.taskRepository.findOne({
        where: { project: { projectId }, assignee: { id: userId } },
      });
      if (!assignedTask) {
        throw new ForbiddenException("You cannot view this project's tasks");
      }
    }

    const { status, priority, page = 1, limit = 10, search } = query;
    const searchTerm = search?.trim();

    const [tasks, total] = await this.taskRepository.findAndCount({
      where: {
        project: { projectId },
        ...(!ownedProject && { assignee: { id: userId } }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(searchTerm && { title: ILike(`%${searchTerm}%`) }),
      },
      relations: { assignee: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      tasks: tasks.map((task) => this.toTaskResponse(task, projectId)),
      total,
      page,
      limit,
    };
  }

  async getTaskById(projectId: number, taskId: number, userId: number) {
    const task = await this.findTaskById(projectId, taskId);
    const ownedProject = await this.projectRepository.findOne({
      where: { projectId, owner: { id: userId } },
    });
    if (!ownedProject && task.assignee?.id !== userId) {
      throw new ForbiddenException('You cannot view this task');
    }
    return this.toTaskResponse(task, projectId);
  }

  async updateTask(
    projectId: number,
    taskId: number,
    userId: number,
    payload: UpdateTaskDto,
  ) {
    const task = await this.findTaskById(projectId, taskId);
    const ownedProject = await this.projectRepository.findOne({
      where: { projectId, owner: { id: userId } },
    });
    const isOwner = !!ownedProject;
    const isAssignee = task.assignee?.id === userId;
    if (!isOwner && !isAssignee) {
      throw new ForbiddenException('You cannot update this task');
    }

    const changesOtherThanStatus =
      payload.taskName !== undefined ||
      payload.taskDescription !== undefined ||
      payload.taskPriority !== undefined ||
      payload.dueDate !== undefined ||
      payload.assigneeEmail !== undefined;

    if (!isOwner && changesOtherThanStatus) {
      throw new ForbiddenException('Assignees can only change task status');
    }

    if (payload.taskName !== undefined) task.title = payload.taskName;
    if (payload.taskDescription !== undefined)
      task.description = payload.taskDescription ?? null;
    if (payload.taskPriority !== undefined)
      task.priority = payload.taskPriority;
    if (payload.dueDate !== undefined) task.dueDate = payload.dueDate ?? null;
    if (payload.taskStatus !== undefined) task.status = payload.taskStatus;
    if (payload.assigneeEmail === null) {
      task.assignee = null;
    } else if (payload.assigneeEmail !== undefined) {
      task.assignee = await this.findAssignedByEmail(payload.assigneeEmail);
    }
    const saved = await this.taskRepository.save(task);
    return this.toTaskResponse(saved, projectId);
  }

  async deleteTask(projectId: number, taskId: number, userId: number) {
    const project = await this.findProjectById(projectId, userId);

    const task = await this.findTaskById(project.projectId, taskId);

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.taskRepository.delete(task.id);

    return {
      message: 'Task deleted successfully',
      taskId: task.id,
    };
  }
  async getAssignedToMe(userId: number, query: GetAssignedTasksQueryDto) {
    const { status, priority, projectId, page = 1, limit = 10, search } = query;

    const searchTerm = search?.trim();
    const [tasks, total] = await this.taskRepository.findAndCount({
      where: {
        assignee: { id: userId },
        ...(projectId && { project: { projectId } }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(searchTerm && { title: ILike(`%${searchTerm}%`) }),
      },
      relations: { project: true, assignee: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const taskResponses = tasks.map((task) => ({
      ...this.toTaskResponse(task, task.project.projectId),
      projectName: task.project.projectName,
    }));

    return { tasks: taskResponses, total, page, limit };
  }

  async getAssignedProjects(userId: number) {
    return this.taskRepository
      .createQueryBuilder('task')
      .innerJoin('task.project', 'project')
      .innerJoin('task.assignee', 'assignee')
      .where('assignee.id = :userId', { userId })
      .select('project.projectId', 'projectId')
      .addSelect('project.projectName', 'projectName')
      .distinct(true)
      .orderBy('project.projectName', 'ASC')
      .getRawMany<{ projectId: number; projectName: string }>();
  }
}

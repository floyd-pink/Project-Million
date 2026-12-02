// tasks.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TasksService } from './tasks.service.js';

import { ActiveUser } from '../../common/decorators/active-user.decorator.js';
import { CreateTaskDto } from './dto/tasks.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import {
  GetTasksQueryDto,
  GetAssignedTasksQueryDto,
} from './dto/get-tasks-query.dto.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('project/:projectId')
  createTask(
    @Body() createTaskDto: CreateTaskDto,
    @Param('projectId', ParseIntPipe) projectId: number,
    @ActiveUser('sub') userId: number,
  ) {
    return this.tasksService.createTask(createTaskDto, projectId, userId);
  }

  @Get('project/:projectId')
  getTasks(
    @Param('projectId', ParseIntPipe) projectId: number,
    @ActiveUser('sub') userId: number,
    @Query() query: GetTasksQueryDto,
  ) {
    return this.tasksService.getTasks(projectId, userId, query);
  }

  @Get('project/:projectId/:taskId')
  getTaskById(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @ActiveUser('sub') userId: number,
  ) {
    return this.tasksService.getTaskById(projectId, taskId, userId);
  }

  @Patch('project/:projectId/:taskId')
  updateTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @ActiveUser('sub') userId: number,
    @Body() payload: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(projectId, taskId, userId, payload);
  }

  @Delete('project/:projectId/:taskId')
  deleteTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @ActiveUser('sub') userId: number,
  ) {
    return this.tasksService.deleteTask(projectId, taskId, userId);
  }
  @Get('assigned-projects')
  getAssignedProjects(@ActiveUser('sub') userId: number) {
    return this.tasksService.getAssignedProjects(userId);
  }
  @Get('assigned-to-me')
  getAssignedToMe(
    @ActiveUser('sub') userId: number,
    @Query() query: GetAssignedTasksQueryDto,
  ) {
    return this.tasksService.getAssignedToMe(userId, query);
  }
}

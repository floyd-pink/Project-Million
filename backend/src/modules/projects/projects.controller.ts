import {
  Controller,
  Post,
  UseGuards,
  Body,
  Get,
  Query,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { CreateProjectDto } from './dto/projects.dto.js';
import { ProjectsService } from './projects.service.js';
import { ActiveUser } from '../../common/decorators/active-user.decorator.js';
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  async createProject(
    @Body() payload: CreateProjectDto,
    @ActiveUser('sub') userId: number,
  ) {
    return this.projectsService.createProject(payload, userId);
  }

  @Get('my-projects')
  async getMyAllProjects(@ActiveUser('sub') userId: number) {
    return this.projectsService.getMyAllProjects(userId);
  }

  @Get(':projectId')
  async getProjectById(
    @ActiveUser('sub') userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
  ) {
    return this.projectsService.getProjectById(projectId, userId);
  }
}

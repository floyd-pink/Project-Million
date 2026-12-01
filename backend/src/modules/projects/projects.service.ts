import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProjectDto, UpdateProjectDto } from './dto/projects.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Project } from './entities/project.entity.js';
import { Repository } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,

    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}
  async createProject(payload: CreateProjectDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      const newProject = this.projectRepository.create({
        projectName: payload.projectName,
        description: payload.description,
        owner: user,
      });
      const savedProject = await this.projectRepository.save(newProject);

      return {
        project: {
          id: savedProject.projectId,
          name: savedProject.projectName,
          description: savedProject.description,
          owner: savedProject.owner.id,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async getMyAllProjects(userId: number) {
    const IsUserExists = await this.userRepository.findOne({
      where: { id: userId },
    });
    if (!IsUserExists) {
      throw new NotFoundException('User not found');
    }
    const usersProjects = await this.projectRepository.find({
      where: { owner: { id: userId } },
    });

    return usersProjects;
  }

  async getProjectById(projectId: number, userId: number) {
    const project = await this.projectRepository.findOne({
      where: { projectId: projectId, owner: { id: userId } },
    });

    if (!project) {
      throw new NotFoundException('Project not found or you are not the owner');
    }

    return project;
  }

  async updateProject(
    projectId: number,
    userId: number,
    payload: UpdateProjectDto,
  ) {
    const project = await this.getProjectById(projectId, userId);

    if (payload.projectName !== undefined) {
      project.projectName = payload.projectName;
    }
    if (payload.description !== undefined) {
      project.description = payload.description;
    }

    const savedProject = await this.projectRepository.save(project);
    return {
      project: {
        id: savedProject.projectId,
        name: savedProject.projectName,
        description: savedProject.description,
        owner: userId,
      },
    };
  }

  async deleteProject(projectId: number, userId: number) {
    const project = await this.getProjectById(projectId, userId);
    await this.projectRepository.delete(project.projectId);

    return {
      message: 'Project deleted successfully',
      projectId: project.projectId,
    };
  }
}

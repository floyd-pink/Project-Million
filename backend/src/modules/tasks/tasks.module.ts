import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { TasksController } from './tasks.controller.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { Project } from '../projects/entities/project.entity.js';
import { TaskEntity } from './entities/tasks.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([Project, UserEntity, TaskEntity])],
  providers: [TasksService],
  controllers: [TasksController],
})
export class TasksModule {}

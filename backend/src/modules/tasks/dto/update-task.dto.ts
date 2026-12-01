import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TaskPriority } from '../enum/task-priority.enum.js';
import { TaskStatus } from '../enum/task-status.enum.js';

export class UpdateTaskDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  taskName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  taskDescription?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskPriority)
  taskPriority?: TaskPriority;

  @IsOptional()
  @IsEmail()
  assigneeEmail?: string | null;

  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskStatus)
  taskStatus?: TaskStatus;
}

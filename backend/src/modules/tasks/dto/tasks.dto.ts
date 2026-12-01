import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TaskPriority } from '../enum/task-priority.enum.js';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  taskName: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  taskDescription?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  taskPriority?: TaskPriority;

  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  assigneeEmail?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

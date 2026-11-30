import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateProjectDto {
  @IsNotEmpty()
  projectName: string;

  @IsOptional()
  description?: string;
}

export class UpdateProjectDto {
  @IsOptional()
  projectName?: string;

  @IsOptional()
  description?: string;
}

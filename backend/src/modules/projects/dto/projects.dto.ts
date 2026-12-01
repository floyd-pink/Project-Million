import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateProjectDto {
  @IsNotEmpty()
  projectName: string;

  @IsOptional()
  description?: string;
}

export class UpdateProjectDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  projectName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  description?: string | null;
}

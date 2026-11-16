
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsUUID,
    IsEnum,
    IsDateString,
    MaxLength,
    IsArray,
    ArrayUnique,
  } from 'class-validator';
  
  import {
    ProjectStatus,
    ProjectMemberRole,
  } from '../../generated/prisma/client.js';
  
  export class UpdateProjectDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    name?: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    description?: string;
  
    @IsOptional()
    @IsEnum(ProjectStatus)
    status?: ProjectStatus;
  
    @IsOptional()
    @IsDateString()
    startDate?: string;
  
    @IsOptional()
    @IsDateString()
    dueDate?: string;
  
    @IsOptional()
    @IsUUID()
    departmentId?: string | null;
  
    @IsOptional()
    @IsUUID()
    projectManagerId?: string | null;
  
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    @IsUUID('4', { each: true })
    memberIds?: string[];
  
    @IsOptional()
    @IsEnum(ProjectMemberRole)
    defaultMemberRole?: ProjectMemberRole;
  }
  
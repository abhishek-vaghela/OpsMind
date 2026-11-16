
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsUUID,
    IsEnum,
    IsDateString,
    MaxLength,
  } from 'class-validator';
  
  import {
    TaskStatus,
    TaskPriority,
  } from '../../generated/prisma/client.js';
  
  export class CreateTaskDto {
    @IsUUID()
    projectId: string;
  
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    title: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(5000)
    description?: string;
  
    @IsOptional()
    @IsEnum(TaskStatus)
    status?: TaskStatus;
  
    @IsOptional()
    @IsEnum(TaskPriority)
    priority?: TaskPriority;
  
    @IsOptional()
    @IsUUID()
    assignedToId?: string | null;
  
    @IsOptional()
    @IsDateString()
    dueDate?: string | null;
  }
  
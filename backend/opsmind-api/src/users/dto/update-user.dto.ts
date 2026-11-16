
import {
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    MaxLength,
    IsNotEmpty,
    IsUUID,
  } from 'class-validator';
  
  import { UserRole } from '../../generated/prisma/client.js';
  
  export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name?: string;
  
    @IsOptional()
    @IsEmail()
    @MaxLength(254)
    email?: string;
  
    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole;
  
    @IsOptional()
    @IsUUID()
    departmentId?: string | null;
  }
  

import {
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    MaxLength,
    IsNotEmpty,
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
    email?: string;
  
    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole;
  }
  
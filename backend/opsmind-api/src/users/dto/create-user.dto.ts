
import {
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsString,
    MaxLength,
    IsOptional,
    IsUUID,
  } from 'class-validator';
  
  import { UserRole } from '../../generated/prisma/client.js';
  
  export class CreateUserDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;
  
    @IsEmail()
    @MaxLength(254)
    email: string;
  
    @IsEnum(UserRole)
    role: UserRole = UserRole.EMPLOYEE;
  
    @IsOptional()
    @IsUUID()
    departmentId?: string | null;
  }
  
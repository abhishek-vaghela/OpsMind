import {
    IsEmail,
    IsEnum,
    IsOptional,
    MaxLength,
  } from 'class-validator';
  
  import { UserRole } from '../../generated/prisma/client.js';
  
  export class CreateInvitationDto {
    @IsEmail()
    @MaxLength(254)
    email: string;
  
    @IsOptional()
    @IsEnum(UserRole)
    role: UserRole = UserRole.EMPLOYEE;
  }
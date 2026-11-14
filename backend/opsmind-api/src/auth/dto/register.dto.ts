
import {
    IsEmail,
    IsNotEmpty,
    IsString,
    MinLength,
    MaxLength,
    Matches,
  } from 'class-validator';
  
  export class RegisterDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    organizationName: string;
  
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;
  
    @IsEmail()
    @MaxLength(254)
    email: string;
  
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/\S/, {
      message: 'Password cannot contain only whitespace',
    })
    password: string;
  }
  
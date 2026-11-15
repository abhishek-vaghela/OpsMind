
import {
    IsString,
    MinLength,
    MaxLength,
    Matches,
  } from 'class-validator';
  
  export class ResetPasswordDto {
    @IsString()
    @MinLength(64)
    @MaxLength(64)
    token: string;
  
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/\S/, {
      message: 'Password cannot contain only spaces',
    })
    newPassword: string;
  }
  
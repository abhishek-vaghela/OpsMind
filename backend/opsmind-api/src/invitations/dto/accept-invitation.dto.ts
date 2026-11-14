
import {
    IsNotEmpty,
    IsString,
    MaxLength,
    MinLength,
    Matches,
  } from 'class-validator';
  
  export class AcceptInvitationDto {
    @IsString()
    @IsNotEmpty()
    token: string;
  
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;
  
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/\S/, {
      message: 'Password cannot contain only whitespace',
    })
    password: string;
  }
  
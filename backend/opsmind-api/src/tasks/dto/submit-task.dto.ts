
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class SubmitTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  completionNotes: string;
}

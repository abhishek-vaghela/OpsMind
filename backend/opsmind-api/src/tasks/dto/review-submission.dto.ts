
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewSubmissionDto {
  @IsIn(['APPROVED', 'CHANGES_REQUESTED'])
  status: 'APPROVED' | 'CHANGES_REQUESTED';

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  feedback?: string;
}

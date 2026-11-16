
import { IsEnum } from 'class-validator';
import { ProjectMemberRole } from '../../generated/prisma/client.js';

export class UpdateProjectMemberDto {
  @IsEnum(ProjectMemberRole)
  role: ProjectMemberRole;
}

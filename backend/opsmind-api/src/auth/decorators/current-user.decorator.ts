
import {
    createParamDecorator,
    ExecutionContext,
  } from '@nestjs/common';
  
  import { UserRole } from '../../generated/prisma/client.js';
  
  export interface AuthenticatedUser {
    sub: string;
    organizationId: string;
    role: UserRole;
  }
  
  export const CurrentUser = createParamDecorator(
    (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
      const request = context.switchToHttp().getRequest<{
        user: AuthenticatedUser;
      }>();
  
      return request.user;
    },
  );
  
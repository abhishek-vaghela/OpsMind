
import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
    InternalServerErrorException,
  } from '@nestjs/common';
  
  import { JwtService } from '@nestjs/jwt';
  import { PrismaService } from '../../prisma/prisma.service.js';
  
  import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
  
  @Injectable()
  export class JwtAuthGuard implements CanActivate {
    constructor(
      private readonly jwtService: JwtService,
      private readonly prisma: PrismaService,
    ) {}
  
    async canActivate(context: ExecutionContext): Promise<boolean> {
      const request = context.switchToHttp().getRequest<{
        headers: { authorization?: string };
        user?: AuthenticatedUser;
      }>();
  
      const authorization = request.headers.authorization;
  
      if (!authorization?.startsWith('Bearer ')) {
        throw new UnauthorizedException('Access token is required');
      }
  
      const token = authorization.slice(7).trim();
  
      if (!token) {
        throw new UnauthorizedException('Access token is required');
      }
  
      // Step 1: Verify JWT independently.
      let payload: { sub: string };
  
      try {
        payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
  
        if (
          !payload ||
          typeof payload.sub !== 'string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.sub)
        ) {
          throw new UnauthorizedException('Invalid access token');
        }
      } catch {
        throw new UnauthorizedException('Invalid or expired access token');
      }
  
      // Step 2: Fetch current user information from PostgreSQL.
      let user;
  
      try {
        user = await this.prisma.user.findUnique({
          where: {
            id: payload.sub,
          },
          select: {
            id: true,
            organizationId: true,
            role: true,
          },
        });
      } catch {
        throw new InternalServerErrorException(
          'Unable to verify user authentication',
        );
      }
  
      if (!user) {
        throw new UnauthorizedException('User no longer exists');
      }
  
      // Step 3: Attach current database permissions to request.
      request.user = {
        sub: user.id,
        organizationId: user.organizationId,
        role: user.role,
      };
  
      return true;
    }
  }
  

import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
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
  
      if (!authorization || !authorization.startsWith('Bearer ')) {
        throw new UnauthorizedException('Access token is required');
      }
  
      const token = authorization.slice(7);
  
      try {
        const payload = await this.jwtService.verifyAsync<{
          sub: string;
        }>(token);
  
        if (!payload.sub) {
          throw new UnauthorizedException('Invalid access token');
        }
  
        // Fetch the latest user information from PostgreSQL
        const user = await this.prisma.user.findUnique({
          where: {
            id: payload.sub,
          },
          select: {
            id: true,
            organizationId: true,
            role: true,
          },
        });
  
        if (!user) {
          throw new UnauthorizedException('User no longer exists');
        }
  
        // Attach current database permissions to the request
        request.user = {
          sub: user.id,
          organizationId: user.organizationId,
          role: user.role,
        };
  
        return true;
      } catch (error) {
        if (error instanceof UnauthorizedException) {
          throw error;
        }
  
        throw new UnauthorizedException('Invalid or expired access token');
      }
    }
  }
  
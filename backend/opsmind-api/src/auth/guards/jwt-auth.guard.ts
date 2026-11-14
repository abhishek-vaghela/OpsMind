
import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
  } from '@nestjs/common';
  
  import { JwtService } from '@nestjs/jwt';
  
  @Injectable()
  export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) {}
  
    async canActivate(context: ExecutionContext): Promise<boolean> {
      const request = context.switchToHttp().getRequest<{
        headers: { authorization?: string };
        user?: Record<string, unknown>;
      }>();
  
      const authorization = request.headers.authorization;
  
      if (!authorization || !authorization.startsWith('Bearer ')) {
        throw new UnauthorizedException('Access token is required');
      }
  
      const token = authorization.slice(7);
  
      try {
        const payload = await this.jwtService.verifyAsync(token);
        request.user = payload;
        return true;
      } catch {
        throw new UnauthorizedException('Invalid or expired access token');
      }
    }
  }
  
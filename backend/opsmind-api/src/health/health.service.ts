
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async checkHealth() {
    let database: 'connected' | 'unavailable';

    try {
      // Execute a simple query to verify PostgreSQL connectivity.
      await this.prisma.$queryRaw`SELECT 1`;

      database = 'connected';
    } catch {
      database = 'unavailable';
    }

    return {
      status: database === 'connected' ? 'ok' : 'degraded',
      application: 'OpsMind API',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}

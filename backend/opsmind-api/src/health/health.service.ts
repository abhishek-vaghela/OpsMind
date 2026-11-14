
import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  checkHealth() {
    return {
      status: 'ok',
      application: 'OpsMind API',
      database: 'checking',
      timestamp: new Date().toISOString(),
    };
  }
}

import {
    Controller,
    Get,
    UseGuards,
  } from '@nestjs/common';
  
  import { DashboardService } from './dashboard.service.js';
  
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  @Controller('dashboard')
  @UseGuards(JwtAuthGuard)
  export class DashboardController {
    constructor(
      private readonly dashboardService: DashboardService,
    ) {}
  
    @Get('overview')
    getOverview(
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.dashboardService.getOverview(user);
    }
  }
  
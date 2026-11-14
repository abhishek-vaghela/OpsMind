
import { Controller, Get, UseGuards } from '@nestjs/common';

import { OrganizationsService } from './organizations.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Get('me')
  findMyOrganization(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.organizationsService.findById(user.organizationId);
  }
}

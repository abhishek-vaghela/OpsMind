
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    UseGuards,
  } from '@nestjs/common';
  
  import { DepartmentsService } from './departments.service.js';
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  @Controller('departments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  export class DepartmentsController {
    constructor(
      private readonly departmentsService: DepartmentsService,
    ) {}
  
    @Post()
    @Roles('OWNER', 'ADMIN')
    create(
      @CurrentUser() user: AuthenticatedUser,
      @Body() body: { name: string; description?: string },
    ) {
      return this.departmentsService.create(
        user.organizationId,
        body.name,
        body.description,
      );
    }
  
    @Get()
    findAll(@CurrentUser() user: AuthenticatedUser) {
      return this.departmentsService.findAll(user.organizationId);
    }
  
    @Get(':id')
    findOne(
      @CurrentUser() user: AuthenticatedUser,
      @Param('id') id: string,
    ) {
      return this.departmentsService.findOne(user.organizationId, id);
    }
  
    @Patch(':id')
    @Roles('OWNER', 'ADMIN')
    update(
      @CurrentUser() user: AuthenticatedUser,
      @Param('id') id: string,
      @Body() body: { name?: string; description?: string },
    ) {
      return this.departmentsService.update(
        user.organizationId,
        id,
        body,
      );
    }
  
    @Delete(':id')
    @Roles('OWNER', 'ADMIN')
    remove(
      @CurrentUser() user: AuthenticatedUser,
      @Param('id') id: string,
    ) {
      return this.departmentsService.remove(user.organizationId, id);
    }
  }
  
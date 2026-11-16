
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
  
  import { ProjectsService } from './projects.service.js';
  import { CreateProjectDto } from './dto/create-project.dto.js';
  import { UpdateProjectDto } from './dto/update-project.dto.js';
  
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  import { UserRole } from '../generated/prisma/client.js';
  import { AddProjectMemberDto } from './dto/add-project-member.dto.js';
import { UpdateProjectMemberDto } from './dto/update-project-member.dto.js';
  
  @Controller('projects')
  @UseGuards(JwtAuthGuard, RolesGuard)
  export class ProjectsController {
    constructor(
      private readonly projectsService: ProjectsService,
    ) {}
  
    // Create project
    @Post()
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    create(
      @Body() dto: CreateProjectDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.projectsService.create(dto, user);
    }
  
    // Get all accessible projects
    @Get()
    findAll(
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.projectsService.findAll(user);
    }
  
    // Get project details
    @Get(':id')
    findOne(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.projectsService.findOne(id, user);
    }
  
    // Update project
    @Patch(':id')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    update(
      @Param('id') id: string,
      @Body() dto: UpdateProjectDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.projectsService.update(id, dto, user);
    }
  
  // Add a team member
  @Post(':id/members')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  addMember(
    @Param('id') projectId: string,
    @Body() dto: AddProjectMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.addMember(
      projectId,
      dto.userId,
      dto.role,
      user,
    );
  }

  // Update a team member's project role
  @Patch(':id/members/:userId')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  updateMemberRole(
    @Param('id') projectId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateProjectMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.updateMemberRole(
      projectId,
      userId,
      dto.role,
      user,
    );
  }

  // Remove a team member
  @Delete(':id/members/:userId')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  removeMember(
    @Param('id') projectId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.removeMember(
      projectId,
      userId,
      user,
    );
  }

  
    // Delete project
    @Delete(':id')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    remove(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.projectsService.remove(
        id,
        user.organizationId,
      );
    }
  }
  
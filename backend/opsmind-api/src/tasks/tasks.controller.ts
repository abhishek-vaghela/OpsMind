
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
  
  import { TasksService } from './tasks.service.js';
  import { CreateTaskDto } from './dto/create-task.dto.js';
  import { UpdateTaskDto } from './dto/update-task.dto.js';
  import { SubmitTaskDto } from './dto/submit-task.dto.js';
  import { ReviewSubmissionDto } from './dto/review-submission.dto.js';
  
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
  
  import { UserRole } from '../generated/prisma/client.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  @Controller('tasks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  export class TasksController {
    constructor(private readonly tasksService: TasksService) {}
  
    // Create task - OWNER, ADMIN, MANAGER
    @Post()
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    create(
      @Body() dto: CreateTaskDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.create(dto, user);
    }
  
    // Get all accessible tasks
    @Get()
    findAll(@CurrentUser() user: AuthenticatedUser) {
      return this.tasksService.findAll(user);
    }
  
    // Get tasks assigned to current user
    @Get('my-work')
    findMyWork(@CurrentUser() user: AuthenticatedUser) {
      return this.tasksService.findMyWork(user);
    }
  
    // Get one task
    @Get(':id')
    findOne(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.findOne(id, user);
    }
  
    // Employee submits completed work for review
    @Post(':id/submit-for-review')
    @Roles(UserRole.EMPLOYEE)
    submitForReview(
      @Param('id') id: string,
      @Body() dto: SubmitTaskDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.submitForReview(id, dto, user);
    }
  
    // OWNER or authorized MANAGER reviews a submission
    @Patch(':id/submissions/:submissionId/review')
    @Roles(UserRole.OWNER, UserRole.MANAGER)
    reviewSubmission(
      @Param('id') taskId: string,
      @Param('submissionId') submissionId: string,
      @Body() dto: ReviewSubmissionDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.reviewSubmission(
        taskId,
        submissionId,
        dto,
        user,
      );
    }
  
    // Edit task details - management roles only
    @Patch(':id')
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    update(
      @Param('id') id: string,
      @Body() dto: UpdateTaskDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.update(id, dto, user);
    }
  
    // Delete task - management roles only
    @Delete(':id')
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    remove(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.remove(id, user);
    }
  }
  
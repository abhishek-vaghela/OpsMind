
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
  
    @Post()
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    create(
      @Body() dto: CreateTaskDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.create(dto, user);
    }
  
    @Get()
    findAll(@CurrentUser() user: AuthenticatedUser) {
      return this.tasksService.findAll(user);
    }
  
    @Get(':id')
    findOne(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.findOne(id, user);
    }
  
    @Patch(':id')
    @Roles(
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.EMPLOYEE,
    )
    update(
      @Param('id') id: string,
      @Body() dto: UpdateTaskDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.update(id, dto, user);
    }
  
    @Delete(':id')
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    remove(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.tasksService.remove(id, user);
    }
  }
  
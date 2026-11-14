
import {
    Body,
    Controller,
    Get,
    Post,
    Param,
    Patch,
    Delete,
    UseGuards,
  } from '@nestjs/common';
  
  import { UsersService } from './users.service.js';
  import { CreateUserDto } from './dto/create-user.dto.js';
  import { UpdateUserDto } from './dto/update-user.dto.js';
  
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  import { UserRole } from '../generated/prisma/client.js';
  
  @Controller('users')
  @UseGuards(JwtAuthGuard)
  export class UsersController {
    constructor(private readonly usersService: UsersService) {}
    
    @UseGuards(RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    @Post()
    create(
      @Body() dto: CreateUserDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.usersService.create(dto, user);
    }
  
    @Get()
    findAll(@CurrentUser() user: AuthenticatedUser) {
      return this.usersService.findAll(user.organizationId);
    }
  
    @Get(':id')
    findOne(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.usersService.findOne(id, user.organizationId);
    }
  
    @UseGuards(RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    @Patch(':id')
    update(
      @Param('id') id: string,
      @Body() dto: UpdateUserDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.usersService.update(id, dto, user);
    }
  
    @UseGuards(RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    @Delete(':id')
    remove(
      @Param('id') id: string,
      @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.usersService.remove(id, user);
    }
  }
  
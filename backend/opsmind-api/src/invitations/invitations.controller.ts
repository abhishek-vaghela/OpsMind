
import {
    Body,
    Controller,
    Post,
    UseGuards,
  } from '@nestjs/common';
  
  import { InvitationsService } from './invitations.service.js';
  
  import { CreateInvitationDto } from './dto/create-invitation.dto.js';
  import { AcceptInvitationDto } from './dto/accept-invitation.dto.js';
  
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
  
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  import { UserRole } from '../generated/prisma/client.js';
  
  @Controller('invitations')
  export class InvitationsController {
    constructor(
      private readonly invitationsService: InvitationsService,
    ) {}
  
    // Only authenticated OWNER and ADMIN and  MANAGER  users can create invitations.
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
    create(
      @Body() dto: CreateInvitationDto,
      @CurrentUser() user: AuthenticatedUser,
    ) {
      return this.invitationsService.create(dto, user);
    }
  
    // Public endpoint: invited employees do not need to log in.
    @Post('accept')
    accept(@Body() dto: AcceptInvitationDto) {
      return this.invitationsService.accept(dto);
    }
  }
  
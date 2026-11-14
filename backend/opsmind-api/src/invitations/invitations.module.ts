import { Module } from '@nestjs/common';

import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';

import { AuthModule } from '../auth/auth.module.js';
import { EmailModule } from '../email/email.module.js';

@Module({
  imports: [
    AuthModule,
    EmailModule,
  ],
  controllers: [InvitationsController],
  providers: [InvitationsService],
})
export class InvitationsModule {}
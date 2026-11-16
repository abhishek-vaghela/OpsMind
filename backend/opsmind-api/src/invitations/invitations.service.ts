
import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    ServiceUnavailableException,
  } from '@nestjs/common';
  import { EmailService } from '../email/email.service.js';
  import { createHash, randomBytes } from 'node:crypto';
  import * as bcrypt from 'bcrypt';
  import { ConfigService } from '@nestjs/config';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  import { Prisma, UserRole } from '../generated/prisma/client.js';
  
  import { CreateInvitationDto } from './dto/create-invitation.dto.js';
  import { AcceptInvitationDto } from './dto/accept-invitation.dto.js';
  
  @Injectable()
  export class InvitationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly emailService: EmailService,
        private readonly configService: ConfigService,
      ) {}
  
    private generateInvitationToken() {
      const token = randomBytes(32).toString('hex');
  
      const tokenHash = createHash('sha256')
        .update(token)
        .digest('hex');
  
      return { token, tokenHash };
    }
  
    async create(
      dto: CreateInvitationDto,
      currentUser: AuthenticatedUser,
    ) {
      const email = dto.email.trim().toLowerCase();
      const role = dto.role ?? UserRole.EMPLOYEE;
  
   // OWNER -> ADMIN, MANAGER, EMPLOYEE
// ADMIN -> MANAGER, EMPLOYEE
// MANAGER -> EMPLOYEE
const allowedRoles: UserRole[] =
currentUser.role === UserRole.OWNER
  ? [UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]
  : currentUser.role === UserRole.ADMIN
    ? [UserRole.MANAGER, UserRole.EMPLOYEE]
    : currentUser.role === UserRole.MANAGER
      ? [UserRole.EMPLOYEE]
      : [];
  
      if (!allowedRoles.includes(role)) {
        throw new ForbiddenException(
          'You are not allowed to invite a user with this role',
        );
      }
  
      // User emails are globally unique in the current database schema.
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
  
      if (existingUser) {
        throw new ConflictException(
          'A user with this email already exists',
        );
      }
  
      const now = new Date();
  
      const existingInvitation =
        await this.prisma.invitation.findFirst({
          where: {
            organizationId: currentUser.organizationId,
            email,
            acceptedAt: null,
            expiresAt: { gt: now },
          },
          select: { id: true },
        });
  
      if (existingInvitation) {
        throw new ConflictException(
          'An active invitation already exists for this email',
        );
      }
  
      const { token, tokenHash } = this.generateInvitationToken();
  
      const expiresAt = new Date(
        now.getTime() + 24 * 60 * 60 * 1000,
      );
  
      const invitation = await this.prisma.invitation.create({
        data: {
          organizationId: currentUser.organizationId,
          invitedById: currentUser.sub,
          email,
          role,
          tokenHash,
          expiresAt,
        },
        select: {
          id: true,
          email: true,
          role: true,
          expiresAt: true,
          createdAt: true,
        },
      });
  
      // Development response: the raw token will later be placed
      // in an email invitation link. Never store it in the database.
 
const frontendUrl = this.configService
.getOrThrow<string>('FRONTEND_URL')
.replace(/\/+$/, '');

const invitationUrl = new URL(
'/accept-invitation',
frontendUrl,
);

invitationUrl.searchParams.set('token', token);

try {
await this.emailService.sendEmail(
  email,
  'You are invited to join OpsMind',
  this.buildInvitationEmail(
    'there',
    invitationUrl.toString(),
  ),
);
} catch {
// Remove the invitation if email delivery fails.
await this.prisma.invitation.delete({
  where: { id: invitation.id },
});

throw new ServiceUnavailableException(
  'Unable to send invitation email. Please try again.',
);
}

return {
message: 'Invitation created and email sent successfully',
invitation,
};

    }


async accept(dto: AcceptInvitationDto) {
    const tokenHash = createHash('sha256')
      .update(dto.token)
      .digest('hex');
  
    const password = dto.password;
  
    // bcrypt only supports passwords up to 72 bytes.
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password must not exceed 72 bytes',
      );
    }
  
    const name = dto.name.trim();
  
    if (!name) {
      throw new BadRequestException('Name cannot be empty');
    }
  
    const now = new Date();
  
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Find the invitation using its hashed token.
        const invitation = await tx.invitation.findUnique({
          where: { tokenHash },
        });
  
        if (
          !invitation ||
          invitation.acceptedAt ||
          invitation.expiresAt <= now
        ) {
          throw new BadRequestException(
            'Invitation is invalid, expired, or already used',
          );
        }
  
        // Prevent an existing account from using this invitation.
        const existingUser = await tx.user.findUnique({
          where: { email: invitation.email },
          select: { id: true },
        });
  
        if (existingUser) {
          throw new ConflictException(
            'An account with this email already exists',
          );
        }
  
        // Atomically mark the invitation as accepted.
        // This prevents the same invitation being used twice.
        const accepted = await tx.invitation.updateMany({
          where: {
            id: invitation.id,
            acceptedAt: null,
            expiresAt: { gt: now },
          },
          data: {
            acceptedAt: now,
          },
        });
  
        if (accepted.count !== 1) {
          throw new BadRequestException(
            'Invitation is invalid, expired, or already used',
          );
        }
  
        // Securely hash the employee's password.
        const passwordHash = await bcrypt.hash(password, 12);
  
        // Create the employee account.
        const user = await tx.user.create({
          data: {
            organizationId: invitation.organizationId,
            name,
            email: invitation.email,
            passwordHash,
            role: invitation.role,
          },
          select: {
            id: true,
            organizationId: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        });
  
        return {
          message: 'Account activated successfully',
          user,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
  
      throw error;
    }
  }


private buildInvitationEmail(
    name: string,
    invitationUrl: string,
  ): string {
    return `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:30px;background:#f4f5f7;font-family:Arial,sans-serif;">
          <div style="max-width:560px;margin:auto;background:#ffffff;padding:36px;border-radius:12px;">
  
            <h1 style="color:#111827;margin-bottom:8px;">
              Welcome to OpsMind
            </h1>
  
            <p style="color:#4b5563;font-size:15px;">
              Hello ${this.escapeHtml(name)},
            </p>
  
            <p style="color:#4b5563;font-size:15px;line-height:1.7;">
              You've been invited to join an organization on OpsMind.
              Accept your invitation to activate your account and get started.
            </p>
  
            <a href="${this.escapeHtml(invitationUrl)}"
               style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:8px;margin:20px 0;">
              Accept Invitation
            </a>
  
            <p style="color:#6b7280;font-size:13px;line-height:1.6;">
              This invitation expires in 24 hours and can only be used once.
            </p>
  
            <p style="color:#9ca3af;font-size:12px;">
              If you weren't expecting this invitation, you can ignore this email.
            </p>
  
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:25px 0;">
  
            <p style="color:#9ca3af;font-size:12px;">
              © OpsMind. All rights reserved.
            </p>
  
          </div>
        </body>
      </html>
    `;
  }
  
  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
  
      return entities[character];
    });
  }
  
  
  }
  
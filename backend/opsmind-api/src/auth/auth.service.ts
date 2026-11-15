
import {
    Injectable,
    NotFoundException,
    ConflictException,
    UnauthorizedException,
    BadRequestException,
  } from '@nestjs/common';
  
  import { JwtService } from '@nestjs/jwt';
  import * as bcrypt from 'bcrypt';
  
  import { createHash, randomBytes } from 'node:crypto';
  
  import {
    Prisma,
    UserRole,
  } from '../generated/prisma/client.js';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { EmailService } from '../email/email.service.js';
  
  import { RegisterDto } from './dto/register.dto.js';
  import { LoginDto } from './dto/login.dto.js';
  
  @Injectable()
  export class AuthService {
    constructor(
      private readonly prisma: PrismaService,
      private readonly jwtService: JwtService,
      private readonly emailService: EmailService,
    ) {}
  
    // Validate bcrypt's 72-byte password limit.
    private validatePasswordLength(password: string): boolean {
      return Buffer.byteLength(password, 'utf8') <= 72;
    }
  
    // Register a new organization and its first OWNER.
    async register(dto: RegisterDto) {
      const email = dto.email.trim().toLowerCase();
  
      if (!this.validatePasswordLength(dto.password)) {
        throw new BadRequestException(
          'Password must not exceed 72 bytes.',
        );
      }
  
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });
  
      if (existingUser) {
        throw new ConflictException('Email already registered.');
      }
  
      const passwordHash = await bcrypt.hash(dto.password, 12);
  
      const user = await this.prisma
        .$transaction(async (tx) => {
          const organization = await tx.organization.create({
            data: {
              name: dto.organizationName.trim(),
            },
          });
  
          return tx.user.create({
            data: {
              organizationId: organization.id,
              name: dto.name.trim(),
              email,
              passwordHash,
              role: UserRole.OWNER,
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
        })
        .catch((error: unknown) => {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          ) {
            throw new ConflictException('Email already registered.');
          }
  
          throw error;
        });
  
      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        organizationId: user.organizationId,
        role: user.role,
      });
  
      return {
        message: 'Organization registered successfully.',
        accessToken,
        user,
      };
    }
  
    // Get current logged-in user's profile.
    async getProfile(userId: string) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          organizationId: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
          organization: {
            select: {
              name: true,
            },
          },
        },
      });
  
      if (!user) {
        throw new NotFoundException('User not found.');
      }
  
      return user;
    }
  
    // Login an existing user.
    async login(dto: LoginDto) {
      const email = dto.email.trim().toLowerCase();
  
      const user = await this.prisma.user.findUnique({
        where: { email },
      });
  
      if (!user || !user.passwordHash) {
        throw new UnauthorizedException(
          'Invalid email or password.',
        );
      }
  
      if (!this.validatePasswordLength(dto.password)) {
        throw new UnauthorizedException(
          'Invalid email or password.',
        );
      }
  
      const passwordMatches = await bcrypt.compare(
        dto.password,
        user.passwordHash,
      );
  
      if (!passwordMatches) {
        throw new UnauthorizedException(
          'Invalid email or password.',
        );
      }
  
      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        organizationId: user.organizationId,
        role: user.role,
      });
  
      return {
        message: 'Login successful.',
        accessToken,
        user: {
          id: user.id,
          organizationId: user.organizationId,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }
  
    // Request a password reset email.
    async forgotPassword(emailInput: string) {
      const email = emailInput.trim().toLowerCase();
  
      const response = {
        message:
          'If an account exists with this email, a password reset link will be sent.',
      };
  
      const user = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
        },
      });
  
      if (!user) {
        return response;
      }
  
      // Generate a secure random token.
      const resetToken = randomBytes(32).toString('hex');
  
      // Store only the SHA-256 token hash.
      const tokenHash = createHash('sha256')
        .update(resetToken)
        .digest('hex');
  
      // Token expires after 30 minutes.
      const expiresAt = new Date(
        Date.now() + 30 * 60 * 1000,
      );
  
      // Remove previous reset requests.
      await this.prisma.passwordReset.deleteMany({
        where: { userId: user.id },
      });
  
      // Store the new reset request.
      await this.prisma.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
  
      const frontendUrl = (
        process.env.FRONTEND_URL || 'http://localhost:3001'
      ).replace(/\/+$/, '');
  
      const resetUrl =
        `${frontendUrl}/reset-password?token=${resetToken}`;
  
      // Send password reset email.
      try {
 
await this.emailService.sendEmail(
    user.email,
    'Your OpsMind Account | Password Reset',
    `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <title>Reset your OpsMind password</title>
  </head>
  
  <body style="margin:0;padding:0;background:#f5f3fc;font-family:Arial,Helvetica,sans-serif;color:#29243b;">
  
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      Securely reset your OpsMind password. Your link expires in 30 minutes.
    </div>
  
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5f3fc;padding:40px 12px;">
      <tr>
        <td align="center">
  
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;">
  
            <!-- Brand header -->
            <tr>
              <td align="center" style="background:#34236e;padding:34px 20px;border-radius:20px 20px 0 0;">
  
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" valign="middle" width="43" height="43" style="background:#9477f4;border-radius:12px;color:#ffffff;font-size:25px;font-weight:bold;">
                      O
                    </td>
                    <td style="padding-left:12px;color:#ffffff;font-size:27px;font-weight:bold;letter-spacing:-1px;">
                      OpsMind
                    </td>
                  </tr>
                </table>
  
                <p style="margin:14px 0 0;color:#d8cdfd;font-size:10px;letter-spacing:2.5px;">
                  YOUR WORKSPACE. REIMAGINED.
                </p>
  
              </td>
            </tr>
  
            <!-- Accent strip -->
            <tr>
              <td height="4" style="background:#bd78e5;font-size:0;line-height:4px;">
                &nbsp;
              </td>
            </tr>
  
            <!-- Main card -->
            <tr>
              <td style="background:#ffffff;padding:42px 38px 38px;">
  
                <!-- Security icon -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center">
  
                      <div style="width:76px;height:76px;line-height:76px;background:#f1edff;border-radius:23px;color:#7958e9;font-size:35px;text-align:center;">
                        &#128274;
                      </div>
  
                      <p style="margin:25px 0 10px;color:#9477e8;font-size:10px;font-weight:bold;letter-spacing:2.5px;">
                        ACCOUNT SECURITY
                      </p>
  
                      <h1 style="margin:0;color:#29243b;font-size:29px;line-height:38px;letter-spacing:-1px;font-weight:700;">
                        Let's get you back in.
                      </h1>
  
                      <p style="margin:12px 0 0;color:#918da0;font-size:14px;line-height:24px;">
                        A secure new beginning for your workspace.
                      </p>
  
                    </td>
                  </tr>
                </table>
  
                <!-- Message -->
                <p style="margin:34px 0 12px;color:#393449;font-size:15px;line-height:25px;">
                  Hi there,
                </p>
  
                <p style="margin:0;color:#777386;font-size:14px;line-height:25px;">
                  We received a request to reset the password associated with your OpsMind account.
                </p>
  
                <p style="margin:12px 0 0;color:#777386;font-size:14px;line-height:25px;">
                  Click below to securely create a new password and get back to managing your workspace.
                </p>
  
                <!-- CTA -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:30px 0;">
                  <tr>
                    <td align="center">
  
                      <a href="${resetUrl}"
                        style="display:inline-block;padding:17px 34px;background:#7958e9;background-image:linear-gradient(110deg,#d66ac2,#a65bdc,#7856e9);border-radius:50px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;letter-spacing:0.4px;">
                        SECURELY RESET PASSWORD &nbsp; &#8594;
                      </a>
  
                    </td>
                  </tr>
                </table>
  
                <!-- Expiry card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5f1ff;border-radius:13px;">
                  <tr>
                    <td width="48" align="center" style="padding:17px 0 17px 12px;font-size:22px;color:#7958e9;">
                      &#9200;
                    </td>
                    <td style="padding:15px 15px 15px 5px;">
                      <p style="margin:0;color:#55438f;font-size:13px;font-weight:bold;">
                        Your reset link expires in 30 minutes
                      </p>
                      <p style="margin:5px 0 0;color:#8d84a5;font-size:11px;line-height:18px;">
                        For your security, this link can only be used once.
                      </p>
                    </td>
                  </tr>
                </table>
  
                <!-- Backup link -->
                <p style="margin:30px 0 9px;color:#918da0;font-size:12px;line-height:20px;">
                  Having trouble with the button? Copy this secure link into your browser:
                </p>
  
                <p style="margin:0;word-break:break-all;font-size:12px;line-height:21px;">
                  <a href="${resetUrl}" style="color:#7958e9;text-decoration:underline;">
                    ${resetUrl}
                  </a>
                </p>
  
                <!-- Divider -->
                <div style="height:1px;background:#eeeaf5;margin:30px 0;"></div>
  
                <!-- Security note -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td width="35" valign="top" style="font-size:20px;color:#7958e9;">
                      &#128737;
                    </td>
                    <td>
                      <p style="margin:0 0 7px;color:#393449;font-size:13px;font-weight:bold;">
                        Wasn't you?
                      </p>
                      <p style="margin:0;color:#858096;font-size:12px;line-height:21px;">
                        If you didn't request a password reset, simply ignore this email. Your existing password will remain unchanged.
                      </p>
                    </td>
                  </tr>
                </table>
  
              </td>
            </tr>
  
            <!-- Footer -->
            <tr>
              <td align="center" style="background:#29204f;padding:29px 20px;border-radius:0 0 20px 20px;">
  
                <p style="margin:0;color:#ffffff;font-size:19px;font-weight:bold;letter-spacing:-0.5px;">
                  OpsMind
                </p>
  
                <p style="margin:9px 0 18px;color:#c9c0ed;font-size:12px;">
                  Think clearly. Work intelligently.
                </p>
  
                <div style="height:1px;max-width:300px;background:#51447c;margin:0 auto 17px;"></div>
  
                <p style="margin:0;color:#aaa0cb;font-size:11px;line-height:20px;">
                  &copy; 2026 OpsMind. All rights reserved.
                </p>
  
                <p style="margin:5px 0 0;color:#aaa0cb;font-size:10px;">
                  Automated account security notification.
                </p>
  
              </td>
            </tr>
  
          </table>
  
        </td>
      </tr>
    </table>
  
  </body>
  </html>
    `,
  );
  
      } catch {
        // Remove the reset request if email delivery fails.
        await this.prisma.passwordReset.deleteMany({
          where: {
            userId: user.id,
            tokenHash,
          },
        });
  
        throw new BadRequestException(
          'Unable to send the password reset email. Please try again later.',
        );
      }
  
      return response;
    }
  
    // Reset password using a valid reset token.
    async resetPassword(token: string, newPassword: string) {
      if (!this.validatePasswordLength(newPassword)) {
        throw new BadRequestException(
          'Password must not exceed 72 bytes.',
        );
      }
  
      if (!/^[a-f0-9]{64}$/i.test(token)) {
        throw new BadRequestException(
          'Invalid or expired reset link.',
        );
      }
  
      // Hash the supplied token.
      const tokenHash = createHash('sha256')
        .update(token)
        .digest('hex');
  
      const resetRequest =
        await this.prisma.passwordReset.findUnique({
          where: { tokenHash },
          select: {
            id: true,
            userId: true,
            expiresAt: true,
            usedAt: true,
          },
        });
  
      if (
        !resetRequest ||
        resetRequest.usedAt ||
        resetRequest.expiresAt <= new Date()
      ) {
        throw new BadRequestException(
          'Invalid or expired reset link.',
        );
      }
  
      // Hash the new password.
      const passwordHash = await bcrypt.hash(newPassword, 12);
  
      // Claim token and update password atomically.
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.passwordReset.updateMany({
          where: {
            id: resetRequest.id,
            tokenHash,
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
          data: {
            usedAt: new Date(),
          },
        });
  
        if (claimed.count !== 1) {
          throw new BadRequestException(
            'Invalid or expired reset link.',
          );
        }
  
        await tx.user.update({
          where: {
            id: resetRequest.userId,
          },
          data: {
            passwordHash,
          },
        });
  
        // Invalidate other outstanding reset requests.
        await tx.passwordReset.deleteMany({
          where: {
            userId: resetRequest.userId,
            id: { not: resetRequest.id },
          },
        });
      });
  
      return {
        message:
          'Password reset successfully. Please log in again.',
      };
    }
  }
  
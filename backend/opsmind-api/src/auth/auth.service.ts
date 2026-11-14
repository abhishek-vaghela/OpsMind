
import {
    Injectable,
    NotFoundException,
    ConflictException,
    UnauthorizedException,
    BadRequestException,
  } from '@nestjs/common';
  
  import { JwtService } from '@nestjs/jwt';
  import * as bcrypt from 'bcrypt';
  
  import {
    Prisma,
    UserRole,
  } from '../generated/prisma/client.js';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { RegisterDto } from './dto/register.dto.js';
  import { LoginDto } from './dto/login.dto.js';
  
  @Injectable()
  export class AuthService {
    constructor(
      private readonly prisma: PrismaService,
      private readonly jwtService: JwtService,
    ) {}
  
    // Ensure passwords do not exceed bcrypt's 72-byte limit.
    private validatePasswordLength(password: string): boolean {
      return Buffer.byteLength(password, 'utf8') <= 72;
    }
  
    // Register a new organization and its first OWNER.
    async register(dto: RegisterDto) {
      const email = dto.email.trim().toLowerCase();
  
      // Validate password byte length.
      if (!this.validatePasswordLength(dto.password)) {
        throw new BadRequestException(
          'Password must not exceed 72 bytes',
        );
      }
  
      // Check whether email is already registered.
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });
  
      if (existingUser) {
        throw new ConflictException('Email already registered');
      }
  
      // Hash password before storing it.
      const passwordHash = await bcrypt.hash(dto.password, 12);
  
      // Create organization and OWNER account atomically.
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
          // Handle duplicate email race conditions.
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          ) {
            throw new ConflictException('Email already registered');
          }
  
          throw error;
        });
  
      // Generate JWT access token.
      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        organizationId: user.organizationId,
        role: user.role,
      });
  
      return {
        message: 'Organization registered successfully',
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
        },
      });
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
  
      return user;
    }
  
    // Login an existing user.
    async login(dto: LoginDto) {
      const email = dto.email.trim().toLowerCase();
  
      // Find user by normalized email.
      const user = await this.prisma.user.findUnique({
        where: { email },
      });
  
      if (!user || !user.passwordHash) {
        throw new UnauthorizedException(
          'Invalid email or password',
        );
      }
  
      // Validate bcrypt password byte length.
      if (!this.validatePasswordLength(dto.password)) {
        throw new UnauthorizedException(
          'Invalid email or password',
        );
      }
  
      // Compare submitted password with stored hash.
      const passwordMatches = await bcrypt.compare(
        dto.password,
        user.passwordHash,
      );
  
      if (!passwordMatches) {
        throw new UnauthorizedException(
          'Invalid email or password',
        );
      }
  
      // Generate JWT access token.
      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        organizationId: user.organizationId,
        role: user.role,
      });
  
      return {
        message: 'Login successful',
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
  }
  
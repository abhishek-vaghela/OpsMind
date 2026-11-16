
import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
  } from '@nestjs/common';
  
  import { Prisma, UserRole } from '../generated/prisma/client.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  import { PrismaService } from '../prisma/prisma.service.js';
  import { CreateUserDto } from './dto/create-user.dto.js';
  import { UpdateUserDto } from './dto/update-user.dto.js';
  
  // Fields allowed in API responses.
  // passwordHash is intentionally excluded.
  const safeUserSelect = {
    id: true,
    organizationId: true,
    name: true,
    email: true,
    role: true,
    createdAt: true,
    updatedAt: true,
    departmentId: true,
  } as const;
  
  @Injectable()
  export class UsersService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Retry serializable transactions when PostgreSQL detects a conflict.
    private async runSerializableTransaction<T>(
      operation: (tx: Prisma.TransactionClient) => Promise<T>,
    ): Promise<T> {
      const maxRetries = 3;
  
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await this.prisma.$transaction(operation, {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          });
        } catch (error) {
          const isSerializationConflict =
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2034';
  
          if (!isSerializationConflict || attempt === maxRetries) {
            throw error;
          }
        }
      }
  
      throw new Error('Transaction retry limit exceeded');
    }
  
    // Check which roles the current user can assign.
    private canAssignRole(
      currentUser: AuthenticatedUser,
      targetRole: UserRole,
    ): boolean {
      if (currentUser.role === UserRole.OWNER) {
        return true;
      }
  
      if (currentUser.role === UserRole.ADMIN) {
        return (
          targetRole === UserRole.MANAGER ||
          targetRole === UserRole.EMPLOYEE
        );
      }
  
      return false;
    }
  
    // Create a user inside the current organization.
    async create(dto: CreateUserDto, currentUser: AuthenticatedUser) {
      if (!this.canAssignRole(currentUser, dto.role)) {
        throw new ForbiddenException(
          'You are not allowed to assign this role',
        );
      }
  
      const organizationId = currentUser.organizationId;
      // Validate department ownership.
if (dto.departmentId) {
    const department = await this.prisma.department.findFirst({
      where: {
        id: dto.departmentId,
        organizationId,
      },
    });
  
    if (!department) {
      throw new NotFoundException(
        'Department not found in your organization',
      );
    }
  }
  
      const organization = await this.prisma.organization.findUnique({
        where: { id: organizationId },
      });
  
      if (!organization) {
        throw new NotFoundException('Organization not found');
      }
  
      try {
        return await this.prisma.user.create({
            data: {
                organizationId,
                departmentId: dto.departmentId ?? null,
                name: dto.name,
                email: dto.email,
                role: dto.role,
              },
          select: safeUserSelect,
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new ConflictException('Email already exists');
        }
  
        throw error;
      }
    }
  
    // Get all users from the current organization.
    async findAll(organizationId: string) {
      return this.prisma.user.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        select: safeUserSelect,
      });
    }
  
    // Get one user from the current organization.
    async findOne(id: string, organizationId: string) {
      const user = await this.prisma.user.findFirst({
        where: {
          id,
          organizationId,
        },
        select: safeUserSelect,
      });
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
  
      return user;
    }
  
    // Update a user inside the current organization.
   
async update(
    id: string,
    dto: UpdateUserDto,
    currentUser: AuthenticatedUser,
  ) {
    const organizationId = currentUser.organizationId;
  
    try {
      return await this.runSerializableTransaction(async (tx) => {
        const targetUser = await tx.user.findFirst({
          where: {
            id,
            organizationId,
          },
        });
  
        if (!targetUser) {
          throw new NotFoundException('User not found');
        }
         // Validate department belongs to the current organization.
if (dto.departmentId) {
    const department = await tx.department.findFirst({
      where: {
        id: dto.departmentId,
        organizationId,
      },
    });
  
    if (!department) {
      throw new NotFoundException(
        'Department not found in your organization',
      );
    }
  }
        // Prevent an OWNER from demoting themselves.
        if (
          id === currentUser.sub &&
          currentUser.role === UserRole.OWNER &&
          dto.role !== undefined &&
          dto.role !== UserRole.OWNER
        ) {
          throw new ForbiddenException(
            'An OWNER cannot demote themselves',
          );
        }
  
        // Check role assignment permissions.
        if (
          dto.role !== undefined &&
          !this.canAssignRole(currentUser, dto.role)
        ) {
          throw new ForbiddenException(
            'You are not allowed to assign this role',
          );
        }
  
        // Protect the last OWNER.
        if (
          targetUser.role === UserRole.OWNER &&
          dto.role !== undefined &&
          dto.role !== UserRole.OWNER
        ) {
          const ownerCount = await tx.user.count({
            where: {
              organizationId,
              role: UserRole.OWNER,
            },
          });
  
          if (ownerCount <= 1) {
            throw new ForbiddenException(
              'The last OWNER cannot be demoted',
            );
          }
        }
  
        // Check duplicate email.
        if (dto.email) {
          const existingUser = await tx.user.findUnique({
            where: { email: dto.email },
          });
  
          if (existingUser && existingUser.id !== id) {
            throw new ConflictException('Email already exists');
          }
        }
  
        return tx.user.update({
          where: {
            id,
            organizationId,
          },
          data: dto,
          select: safeUserSelect,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already exists');
      }
  
      throw error;
    }
  }
  
  
    // Delete a user from the current organization.
    async remove(id: string, currentUser: AuthenticatedUser) {
      const organizationId = currentUser.organizationId;
  
      return this.runSerializableTransaction(async (tx) => {
        const targetUser = await tx.user.findFirst({
          where: {
            id,
            organizationId,
          },
        });
  
        if (!targetUser) {
          throw new NotFoundException('User not found');
        }
  
        // Only OWNER can delete another OWNER.
        if (
          targetUser.role === UserRole.OWNER &&
          currentUser.role !== UserRole.OWNER
        ) {
          throw new ForbiddenException(
            'Only an OWNER can delete another OWNER',
          );
        }
  
        // Protect the last OWNER.
        if (targetUser.role === UserRole.OWNER) {
          const ownerCount = await tx.user.count({
            where: {
              organizationId,
              role: UserRole.OWNER,
            },
          });
  
          if (ownerCount <= 1) {
            throw new ForbiddenException(
              'The last OWNER cannot be deleted',
            );
          }
        }
  
        return tx.user.delete({
          where: {
            id,
            organizationId,
          },
          select: safeUserSelect,
        });
      });
    }
  }
  
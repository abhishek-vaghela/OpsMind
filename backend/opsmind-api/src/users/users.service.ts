
import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
  } from '@nestjs/common';
  
  import { UserRole } from '../generated/prisma/client.js';
  
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { CreateUserDto } from './dto/create-user.dto.js';
  import { UpdateUserDto } from './dto/update-user.dto.js';
  
  @Injectable()
  export class UsersService {
    constructor(private readonly prisma: PrismaService) {}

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
  
    // Create a user inside the current organization
    async create(dto: CreateUserDto, currentUser: AuthenticatedUser) {
        if (!this.canAssignRole(currentUser, dto.role)) {
          throw new ForbiddenException(
            'You are not allowed to assign this role',
          );
        }
      
        const organizationId = currentUser.organizationId;
      
        const organization = await this.prisma.organization.findUnique({
          where: { id: organizationId },
        });
      
        if (!organization) {
          throw new NotFoundException('Organization not found');
        }
      
        const existingUser = await this.prisma.user.findUnique({
          where: { email: dto.email },
        });
      
        if (existingUser) {
          throw new ConflictException('Email already exists');
        }
      
        return this.prisma.user.create({
          data: {
            organizationId,
            name: dto.name,
            email: dto.email,
            role: dto.role,
          },
        });
      }
  
    // Get all users from the current organization
    async findAll(organizationId: string) {
      return this.prisma.user.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
      });
    }
  
    // Get one user from the current organization
    async findOne(id: string, organizationId: string) {
      const user = await this.prisma.user.findFirst({
        where: {
          id,
          organizationId,
        },
      });
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
  
      return user;
    }
  
    // Update a user inside the current organization

    async update(
        id: string,
        dto: UpdateUserDto,
        currentUser: AuthenticatedUser,
      ) {
        const organizationId = currentUser.organizationId;
      
        // Check whether the user belongs to this organization
        await this.findOne(id, organizationId);

        // Prevent an OWNER from demoting themselves
if (
    id === currentUser.sub &&
    currentUser.role === UserRole.OWNER &&
    dto.role &&
    dto.role !== UserRole.OWNER
  ) {
    throw new ForbiddenException(
      'An OWNER cannot demote themselves',
    );
  }
      
        // Check role assignment permissions
        if (
          dto.role &&
          !this.canAssignRole(currentUser, dto.role)
        ) {
          throw new ForbiddenException(
            'You are not allowed to assign this role',
          );
        }
      
        // Check duplicate email
        if (dto.email) {
          const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email },
          });
      
          if (existingUser && existingUser.id !== id) {
            throw new ConflictException('Email already exists');
          }
        }
      
        // Update user
        return this.prisma.user.update({
          where: {
            id,
            organizationId,
          },
          data: dto,
        });
      }
      
  
    // Delete a user from the current organization

   
async remove(id: string, currentUser: AuthenticatedUser) {
    const organizationId = currentUser.organizationId;
  
    return this.prisma.$transaction(
      async (tx) => {
        // Find target user within the organization
        const targetUser = await tx.user.findFirst({
          where: {
            id,
            organizationId,
          },
        });
  
        if (!targetUser) {
          throw new NotFoundException('User not found');
        }
  
        // Only OWNER can delete another OWNER
        if (
          targetUser.role === UserRole.OWNER &&
          currentUser.role !== UserRole.OWNER
        ) {
          throw new ForbiddenException(
            'Only an OWNER can delete another OWNER',
          );
        }
  
        // Prevent deletion of the last OWNER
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
  
        // Delete user
        return tx.user.delete({
          where: {
            id,
            organizationId,
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }
  
      
  }
  
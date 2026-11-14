
import {
    Injectable,
    NotFoundException,
    ConflictException,
  } from '@nestjs/common';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { CreateUserDto } from './dto/create-user.dto.js';
  import { UpdateUserDto } from './dto/update-user.dto.js';
  
  @Injectable()
  export class UsersService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Create a user inside the current organization
    async create(dto: CreateUserDto, organizationId: string) {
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
      organizationId: string,
    ) {
      await this.findOne(id, organizationId);
  
      if (dto.email) {
        const existingUser = await this.prisma.user.findUnique({
          where: { email: dto.email },
        });
  
        if (existingUser && existingUser.id !== id) {
          throw new ConflictException('Email already exists');
        }
      }
  
      return this.prisma.user.update({
        where: {
          id,
          organizationId,
        },
        data: dto,
      });
    }
  
    // Delete a user from the current organization
    async remove(id: string, organizationId: string) {
      await this.findOne(id, organizationId);
  
      return this.prisma.user.delete({
        where: {
          id,
          organizationId,
        },
      });
    }
  }
  

import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
  } from '@nestjs/common';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  
  @Injectable()
  export class DepartmentsService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Create department
    async create(
      organizationId: string,
      name: string,
      description?: string,
    ) {
      const normalizedName = name.trim();
  
      const existing = await this.prisma.department.findUnique({
        where: {
          organizationId_name: {
            organizationId,
            name: normalizedName,
          },
        },
      });
  
      if (existing) {
        throw new ConflictException(
          'Department already exists.',
        );
      }
  
      return this.prisma.department.create({
        data: {
          organizationId,
          name: normalizedName,
          description: description?.trim() || null,
        },
      });
    }
  
    // Get all departments
    async findAll(organizationId: string) {
      return this.prisma.department.findMany({
        where: { organizationId },
        include: {
          _count: {
            select: {
              users: true,
              projects: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
  
    // Get department by ID
    async findOne(organizationId: string, id: string) {
      const department = await this.prisma.department.findFirst({
        where: {
          id,
          organizationId,
        },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          _count: {
            select: { projects: true },
          },
        },
      });
  
      if (!department) {
        throw new NotFoundException('Department not found.');
      }
  
      return department;
    }
  
    // Update department
    async update(
      organizationId: string,
      id: string,
      data: { name?: string; description?: string },
    ) {
      await this.findOne(organizationId, id);
  
      if (data.name !== undefined) {
        const name = data.name.trim();
  
        if (!name) {
          throw new ConflictException('Department name cannot be empty.');
        }
  
        const existing = await this.prisma.department.findFirst({
          where: {
            organizationId,
            name,
            NOT: { id },
          },
        });
  
        if (existing) {
          throw new ConflictException('Department already exists.');
        }
      }
  
      return this.prisma.department.update({
        where: { id },
        data: {
          ...(data.name !== undefined && { name: data.name.trim() }),
          ...(data.description !== undefined && {
            description: data.description.trim() || null,
          }),
        },
      });
    }
  
    // Delete department
    async remove(organizationId: string, id: string) {
      const department = await this.findOne(organizationId, id);
  
      if (department._count.projects > 0) {
        throw new ForbiddenException(
          'Reassign department projects before deleting this department.',
        );
      }
  
      await this.prisma.department.delete({
        where: { id },
      });
  
      return {
        message: 'Department deleted successfully.',
      };
    }
  }
  

import {
    Injectable,
    NotFoundException,
    BadRequestException,
  } from '@nestjs/common';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { CreateTaskDto } from './dto/create-task.dto.js';
  import { UpdateTaskDto } from './dto/update-task.dto.js';
  
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  @Injectable()
  export class TasksService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Create a task
    async create(dto: CreateTaskDto, user: AuthenticatedUser) {
      return this.prisma.$transaction(async (tx) => {
        const project = await tx.project.findFirst({
          where: {
            id: dto.projectId,
            organizationId: user.organizationId,
            ...(user.role !== 'OWNER' && user.role !== 'ADMIN'
              ? { members: { some: { userId: user.sub } } }
              : {}),
          },
        });
  
        if (!project) {
          throw new NotFoundException('Project not found or access denied.');
        }
  
        if (dto.assignedToId) {
          const member = await tx.projectMember.findUnique({
            where: {
              projectId_userId: {
                projectId: dto.projectId,
                userId: dto.assignedToId,
              },
            },
          });
  
          if (!member) {
            throw new BadRequestException(
              'Assigned user must be a member of this project.',
            );
          }
        }
  
        if (dto.dueDate && new Date(dto.dueDate).getTime() < 0) {
          throw new BadRequestException('Invalid due date.');
        }
  
        return tx.task.create({
          data: {
            projectId: dto.projectId,
            createdById: user.sub,
            title: dto.title.trim(),
            description: dto.description?.trim() || null,
            status: dto.status,
            priority: dto.priority,
            assignedToId: dto.assignedToId ?? null,
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          },
          include: {
            assignedTo: {
              select: { id: true, name: true, email: true },
            },
            createdBy: {
              select: { id: true, name: true, email: true },
            },
          },
        });
      });
    }
  
    // List tasks accessible to the current user
    async findAll(user: AuthenticatedUser) {
      return this.prisma.task.findMany({
        where: {
          project: {
            organizationId: user.organizationId,
            ...(user.role !== 'OWNER' && user.role !== 'ADMIN'
              ? { members: { some: { userId: user.sub } } }
              : {}),
          },
        },
        include: {
          project: {
            select: { id: true, name: true },
          },
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
          createdBy: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
  
    // Get one task
    async findOne(id: string, user: AuthenticatedUser) {
      const task = await this.prisma.task.findFirst({
        where: {
          id,
          project: {
            organizationId: user.organizationId,
            ...(user.role !== 'OWNER' && user.role !== 'ADMIN'
              ? { members: { some: { userId: user.sub } } }
              : {}),
          },
        },
        include: {
          project: {
            select: { id: true, name: true },
          },
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
          createdBy: {
            select: { id: true, name: true, email: true },
          },
        },
      });
  
      if (!task) {
        throw new NotFoundException('Task not found.');
      }
  
      return task;
    }
  
    // Update a task
    async update(
      id: string,
      dto: UpdateTaskDto,
      user: AuthenticatedUser,
    ) {
      const existing = await this.findOne(id, user);
  
      if (dto.assignedToId) {
        const member = await this.prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: existing.projectId,
              userId: dto.assignedToId,
            },
          },
        });
  
        if (!member) {
          throw new BadRequestException(
            'Assigned user must be a member of this project.',
          );
        }
      }
  
      return this.prisma.task.update({
        where: { id },
        data: {
          ...(dto.title !== undefined && { title: dto.title.trim() }),
          ...(dto.description !== undefined && {
            description: dto.description.trim() || null,
          }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.priority !== undefined && { priority: dto.priority }),
          ...(dto.assignedToId !== undefined && {
            assignedToId: dto.assignedToId,
          }),
          ...(dto.dueDate !== undefined && {
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          }),
        },
        include: {
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
          createdBy: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    }
  
    // Delete a task
    async remove(id: string, user: AuthenticatedUser) {
      await this.findOne(id, user);
  
      await this.prisma.task.delete({
        where: { id },
      });
  
      return { message: 'Task deleted successfully.' };
    }
  }
  
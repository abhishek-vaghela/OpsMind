
import {
    Injectable,
    NotFoundException,
    BadRequestException,
  } from '@nestjs/common';
  
  import {
    ProjectMemberRole,
    Prisma,
  } from '../generated/prisma/client.js';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  import { CreateProjectDto } from './dto/create-project.dto.js';
  import { UpdateProjectDto } from './dto/update-project.dto.js';
  
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
  
  @Injectable()
  export class ProjectsService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Validate department, manager and team members.
    private async validateAssignments(
      tx: Prisma.TransactionClient,
      organizationId: string,
      dto: CreateProjectDto | UpdateProjectDto,
    ) {
      if (dto.departmentId) {
        const department = await tx.department.findFirst({
          where: {
            id: dto.departmentId,
            organizationId,
          },
        });
  
        if (!department) {
          throw new NotFoundException(
            'Department not found in your organization.',
          );
        }
      }
  
      if (dto.projectManagerId) {
        const manager = await tx.user.findFirst({
          where: {
            id: dto.projectManagerId,
            organizationId,
          },
        });
  
        if (!manager) {
          throw new NotFoundException(
            'Project manager not found in your organization.',
          );
        }
      }
  
      if (dto.memberIds?.length) {
        const members = await tx.user.findMany({
          where: {
            id: { in: dto.memberIds },
            organizationId,
          },
          select: { id: true },
        });
  
        if (members.length !== dto.memberIds.length) {
          throw new BadRequestException(
            'One or more team members do not belong to your organization.',
          );
        }
      }
    }
  
    // Create a project with its manager and team.
    async create(
      dto: CreateProjectDto,
      currentUser: AuthenticatedUser,
    ) {
      return this.prisma.$transaction(async (tx) => {
        const organizationId = currentUser.organizationId;
  
        await this.validateAssignments(
          tx,
          organizationId,
          dto,
        );
  
        if (
          dto.startDate &&
          dto.dueDate &&
          new Date(dto.dueDate) < new Date(dto.startDate)
        ) {
          throw new BadRequestException(
            'Due date cannot be earlier than the start date.',
          );
        }
  
        const members = new Map<
          string,
          ProjectMemberRole
        >();
  
        for (const memberId of dto.memberIds ?? []) {
          members.set(
            memberId,
            dto.defaultMemberRole ?? ProjectMemberRole.MEMBER,
          );
        }
  
        // Automatically include the project manager.
        if (dto.projectManagerId) {
          members.set(
            dto.projectManagerId,
            ProjectMemberRole.MANAGER,
          );
        }
  
        return tx.project.create({
          data: {
            organizationId,
            createdById: currentUser.sub,
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
            status: dto.status,
            startDate: dto.startDate
              ? new Date(dto.startDate)
              : null,
            dueDate: dto.dueDate
              ? new Date(dto.dueDate)
              : null,
            departmentId: dto.departmentId ?? null,
            projectManagerId: dto.projectManagerId ?? null,
  
            members: {
              create: Array.from(members.entries()).map(
                ([userId, role]) => ({
                  userId,
                  role,
                }),
              ),
            },
          },
          include: {
            department: true,
            projectManager: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                  },
                },
              },
            },
            _count: {
              select: { tasks: true },
            },
          },
        });
      });
    }
  
    // List projects accessible to the current user.
    async findAll(currentUser: AuthenticatedUser) {
      const where: Prisma.ProjectWhereInput = {
        organizationId: currentUser.organizationId,
      };
  
      if (
        currentUser.role !== 'OWNER' &&
        currentUser.role !== 'ADMIN'
      ) {
        where.members = {
          some: { userId: currentUser.sub },
        };
      }
  
      return this.prisma.project.findMany({
        where,
        include: {
          department: true,
          projectManager: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
                },
              },
            },
          },
          _count: {
            select: { tasks: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
  
    // Get one project.
    async findOne(
      id: string,
      currentUser: AuthenticatedUser,
    ) {
      const project = await this.prisma.project.findFirst({
        where: {
          id,
          organizationId: currentUser.organizationId,
          ...(currentUser.role !== 'OWNER' &&
          currentUser.role !== 'ADMIN'
            ? {
                members: {
                  some: { userId: currentUser.sub },
                },
              }
            : {}),
        },
        include: {
          department: true,
          projectManager: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
                },
              },
            },
          },
          tasks: true,
          _count: {
            select: { tasks: true },
          },
        },
      });
  
      if (!project) {
        throw new NotFoundException('Project not found.');
      }
  
      return project;
    }
  
    // Update project.
    async update(
      id: string,
      dto: UpdateProjectDto,
      currentUser: AuthenticatedUser,
    ) {
      const existing = await this.prisma.project.findFirst({
        where: {
          id,
          organizationId: currentUser.organizationId,
        },
      });
  
      if (!existing) {
        throw new NotFoundException('Project not found.');
      }
  
      return this.prisma.$transaction(async (tx) => {
        await this.validateAssignments(
          tx,
          currentUser.organizationId,
          dto,
        );
  
        const startDate =
          dto.startDate !== undefined
            ? new Date(dto.startDate)
            : existing.startDate;
  
        const dueDate =
          dto.dueDate !== undefined
            ? new Date(dto.dueDate)
            : existing.dueDate;
  
        if (
          startDate &&
          dueDate &&
          dueDate < startDate
        ) {
          throw new BadRequestException(
            'Due date cannot be earlier than the start date.',
          );
        }
  
        if (dto.memberIds !== undefined) {
          await tx.projectMember.deleteMany({
            where: { projectId: id },
          });
  
          const members = new Map<
            string,
            ProjectMemberRole
          >();
  
          for (const memberId of dto.memberIds) {
            members.set(
              memberId,
              dto.defaultMemberRole ?? ProjectMemberRole.MEMBER,
            );
          }
  
          const managerId =
            dto.projectManagerId !== undefined
              ? dto.projectManagerId
              : existing.projectManagerId;
  
          if (managerId) {
            members.set(managerId, ProjectMemberRole.MANAGER);
          }
  
          if (members.size > 0) {
            await tx.projectMember.createMany({
              data: Array.from(members.entries()).map(
                ([userId, role]) => ({
                  projectId: id,
                  userId,
                  role,
                }),
              ),
            });
          }
        } else if (dto.projectManagerId) {
          await tx.projectMember.upsert({
            where: {
              projectId_userId: {
                projectId: id,
                userId: dto.projectManagerId,
              },
            },
            create: {
              projectId: id,
              userId: dto.projectManagerId,
              role: ProjectMemberRole.MANAGER,
            },
            update: {
              role: ProjectMemberRole.MANAGER,
            },
          });
        }
  
        return tx.project.update({
          where: { id },
          data: {
            ...(dto.name !== undefined && {
              name: dto.name.trim(),
            }),
            ...(dto.description !== undefined && {
              description: dto.description.trim() || null,
            }),
            ...(dto.status !== undefined && {
              status: dto.status,
            }),
            ...(dto.startDate !== undefined && {
              startDate: dto.startDate
                ? new Date(dto.startDate)
                : null,
            }),
            ...(dto.dueDate !== undefined && {
              dueDate: dto.dueDate
                ? new Date(dto.dueDate)
                : null,
            }),
            ...(dto.departmentId !== undefined && {
              departmentId: dto.departmentId,
            }),
            ...(dto.projectManagerId !== undefined && {
              projectManagerId: dto.projectManagerId,
            }),
          },
          include: {
            department: true,
            projectManager: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                  },
                },
              },
            },
          },
        });
      });
    }
  
    // Delete project.


  // Add a member to a project
  async addMember(
    projectId: string,
    userId: string,
    role: ProjectMemberRole,
    currentUser: AuthenticatedUser,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findFirst({
        where: {
          id: projectId,
          organizationId: currentUser.organizationId,
        },
      });

      if (!project) {
        throw new NotFoundException('Project not found.');
      }

      const user = await tx.user.findFirst({
        where: {
          id: userId,
          organizationId: currentUser.organizationId,
        },
      });

      if (!user) {
        throw new NotFoundException(
          'Team member not found in your organization.',
        );
      }

      const existing = await tx.projectMember.findUnique({
        where: {
          projectId_userId: { projectId, userId },
        },
      });

      if (existing) {
        throw new BadRequestException(
          'This user is already a project member.',
        );
      }

      const member = await tx.projectMember.create({
        data: { projectId, userId, role },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      });

      if (role === ProjectMemberRole.MANAGER) {
        await tx.project.update({
          where: { id: projectId },
          data: { projectManagerId: userId },
        });
      }

      return member;
    });
  }

  // Change a project member's role
  async updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectMemberRole,
    currentUser: AuthenticatedUser,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findFirst({
        where: {
          id: projectId,
          organizationId: currentUser.organizationId,
        },
      });

      if (!project) {
        throw new NotFoundException('Project not found.');
      }

      const member = await tx.projectMember.findUnique({
        where: {
          projectId_userId: { projectId, userId },
        },
      });

      if (!member) {
        throw new NotFoundException('Project member not found.');
      }

      const updated = await tx.projectMember.update({
        where: {
          projectId_userId: { projectId, userId },
        },
        data: { role },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      });

      if (role === ProjectMemberRole.MANAGER) {
        await tx.project.update({
          where: { id: projectId },
          data: { projectManagerId: userId },
        });
      } else if (project.projectManagerId === userId) {
        await tx.project.update({
          where: { id: projectId },
          data: { projectManagerId: null },
        });
      }

      return updated;
    });
  }

  // Remove a member from a project
  async removeMember(
    projectId: string,
    userId: string,
    currentUser: AuthenticatedUser,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findFirst({
        where: {
          id: projectId,
          organizationId: currentUser.organizationId,
        },
      });

      if (!project) {
        throw new NotFoundException('Project not found.');
      }

      const member = await tx.projectMember.findUnique({
        where: {
          projectId_userId: { projectId, userId },
        },
      });

      if (!member) {
        throw new NotFoundException('Project member not found.');
      }

      await tx.projectMember.delete({
        where: {
          projectId_userId: { projectId, userId },
        },
      });

      if (project.projectManagerId === userId) {
        await tx.project.update({
          where: { id: projectId },
          data: { projectManagerId: null },
        });
      }

      return {
        message: 'Project member removed successfully.',
      };
    });
  }


  
    async remove(
      id: string,
      organizationId: string,
    ) {
      const project = await this.prisma.project.findFirst({
        where: {
          id,
          organizationId,
        },
      });
  
      if (!project) {
        throw new NotFoundException('Project not found.');
      }
  
      await this.prisma.project.delete({
        where: { id },
      });
  
      return {
        message: 'Project deleted successfully.',
      };
    }
  }
  
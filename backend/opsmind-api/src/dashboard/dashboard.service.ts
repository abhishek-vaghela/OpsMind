
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async getOverview(user: AuthenticatedUser) {
    const organizationId = user.organizationId;

    const [
      totalProjects,
      completedTasks,
      teamMembers,
      pendingTasks,
      projects,
      recentTasks,
      recentActivities,
    ] = await Promise.all([
      this.prisma.project.count({
        where: { organizationId },
      }),

      this.prisma.task.count({
        where: {
          project: { organizationId },
          status: 'COMPLETED',
        },
      }),

      this.prisma.user.count({
        where: { organizationId },
      }),

      this.prisma.task.count({
        where: {
          project: { organizationId },
          status: { not: 'COMPLETED' },
        },
      }),

      this.prisma.project.findMany({
        where: { organizationId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        include: {
          tasks: {
            select: { status: true },
          },
          members: {
            select: { userId: true },
          },
        },
      }),

      this.prisma.task.findMany({
        where: {
          project: { organizationId },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          project: {
            select: { name: true },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),

      this.prisma.activityLog.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    const formattedProjects = projects.map((project) => {
      const totalTasks = project.tasks.length;

      const completedProjectTasks = project.tasks.filter(
        (task) => task.status === 'COMPLETED',
      ).length;

      const progress =
        totalTasks === 0
          ? 0
          : Math.round((completedProjectTasks / totalTasks) * 100);

      return {
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        startDate: project.startDate,
        dueDate: project.dueDate,
        progress,
        totalTasks,
        completedTasks: completedProjectTasks,
        totalMembers: project.members.length,
      };
    });

    return {
      stats: {
        totalProjects,
        completedTasks,
        teamMembers,
        pendingTasks,
      },
      projects: formattedProjects,
      recentTasks,
      recentActivities,
    };
  }
}

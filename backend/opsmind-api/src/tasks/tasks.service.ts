import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { SubmitTaskDto } from './dto/submit-task.dto.js';
import { ReviewSubmissionDto } from './dto/review-submission.dto.js';
import { EmailService } from '../email/email.service.js';
import {
    TaskStatus,
    SubmissionStatus,
    UserRole,
  } from '../generated/prisma/client.js';
  import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
@Injectable()
export class TasksService {
    constructor(
      private readonly prisma: PrismaService,
      private readonly emailService: EmailService,
    ) {}
// Escape HTML in email content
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
// Send email without interrupting the main workflow
    private async sendNotification(
        to: string,
        subject: string,
        html: string,
    ): Promise<boolean> {
      try {
        await this.emailService.sendEmail(to, subject, html);
        return true;
      } catch (error) {
        console.error('OpsMind notification failed:', error);
        return false;
      }
    }
// Create a task
    async create(dto: CreateTaskDto, user: AuthenticatedUser) {
      if (
        user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN &&
        user.role !== UserRole.MANAGER
      ) {
        throw new ForbiddenException(
          'You are not allowed to create tasks.',
        );
      }
      return this.prisma.$transaction(async (tx) => {
        const project = await tx.project.findFirst({
          where: {
            id: dto.projectId,
            organizationId: user.organizationId,
            ...(user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN
              ? { members: { some: { userId: user.sub } } }
              : {}),
          },
        });
        if (!project) {
          throw new NotFoundException(
            'Project not found or access denied.',
          );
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
            ...(user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN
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
          submissions: {
            orderBy: { submittedAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
// Get tasks assigned to the currently logged-in user
    async findMyWork(user: AuthenticatedUser) {
      return this.prisma.task.findMany({
        where: {
          assignedToId: user.sub,
          project: {
            organizationId: user.organizationId,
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
          submissions: {
            orderBy: { submittedAt: 'desc' },
            include: {
              submittedBy: {
                select: { id: true, name: true },
              },
              reviewedBy: {
                select: { id: true, name: true },
              },
            },
          },
        },
        orderBy: [
          { dueDate: 'asc' },
          { createdAt: 'desc' },
        ],
      });
    }
// Get one task
    async findOne(id: string, user: AuthenticatedUser) {
      const task = await this.prisma.task.findFirst({
        where: {
          id,
          project: {
            organizationId: user.organizationId,
            ...(user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN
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
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          submissions: {
            orderBy: { submittedAt: 'desc' },
            include: {
              submittedBy: {
                select: { id: true, name: true, email: true },
              },
              reviewedBy: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      });
      if (!task) {
        throw new NotFoundException('Task not found.');
      }
      return task;
    }
// Employee submits completed work for review
    async submitForReview(
        id: string,
        dto: SubmitTaskDto,
        user: AuthenticatedUser,
    ) {
      if (user.role !== UserRole.EMPLOYEE) {
        throw new ForbiddenException(
          'Only employees can submit tasks for review.',
        );
      }
      const notes = dto.completionNotes.trim();
      if (!notes) {
        throw new BadRequestException(
          'Completion notes are required.',
        );
      }
      const task = await this.findOne(id, user);
      if (task.assignedToId !== user.sub) {
        throw new ForbiddenException(
          'You can only submit tasks assigned to you.',
        );
      }
      if (task.status === TaskStatus.COMPLETED) {
        throw new BadRequestException(
          'This task is already completed.',
        );
      }
      const latestSubmission =
        await this.prisma.taskSubmission.findFirst({
          where: { taskId: id },
          orderBy: { submittedAt: 'desc' },
        });
      if (latestSubmission?.status === SubmissionStatus.PENDING) {
        throw new BadRequestException(
          'This task is already waiting for review.',
        );
      }
      if (
        latestSubmission &&
        latestSubmission.status !== SubmissionStatus.CHANGES_REQUESTED
      ) {
        throw new BadRequestException(
          'This task cannot be submitted again.',
        );
      }
      const submission = await this.prisma.$transaction(
        async (tx) => {
          const created = await tx.taskSubmission.create({
            data: {
              taskId: id,
              submittedById: user.sub,
              completionNotes: notes,
            },
          });
          await tx.task.update({
            where: { id },
            data: { status: TaskStatus.IN_REVIEW },
          });
          return created;
        },
      );
      const notificationSent = await this.sendNotification(
        task.createdBy.email,
        `Task submitted for review: ${task.title}`,
        `
          <h2>Task Submitted for Review</h2>
          <p>Hello ${this.escapeHtml(task.createdBy.name)},</p>
          <p>
            <strong>${this.escapeHtml(task.assignedTo?.name ?? 'An employee')}</strong>
            has submitted a task for your review.
          </p>
          <p><strong>Task:</strong> ${this.escapeHtml(task.title)}</p>
          <p><strong>Completion Notes:</strong></p>
          <p>${this.escapeHtml(notes).replace(/\n/g, '<br>')}</p>
          <p>Please log in to OpsMind to review this submission.</p>
        `,
      );
      return {
        message: 'Task submitted for review successfully.',
        submission,
        notificationSent,
      };
    }
// Owner or authorized Manager reviews a submission
    async reviewSubmission(
        taskId: string,
        submissionId: string,
        dto: ReviewSubmissionDto,
        user: AuthenticatedUser,
    ) {
      if (
user.role !== UserRole.OWNER &&
user.role !== UserRole.MANAGER
      ) {
        throw new ForbiddenException(
          'You are not allowed to review task submissions.',
        );
      }
      const task = await this.findOne(taskId, user);
// OWNER can review every task.
// MANAGER can review only tasks created by a MANAGER.
      if (
user.role === UserRole.MANAGER &&
        task.createdBy.role !== UserRole.MANAGER
      ) {
        throw new ForbiddenException(
          'Managers can only review tasks created by Managers.',
        );
      }
      const submission =
        await this.prisma.taskSubmission.findFirst({
          where: {
            id: submissionId,
            taskId,
            task: {
              project: {
                organizationId: user.organizationId,
              },
            },
          },
          include: {
            submittedBy: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        });
      if (!submission) {
        throw new NotFoundException(
          'Task submission not found.',
        );
      }
      if (submission.status !== SubmissionStatus.PENDING) {
        throw new BadRequestException(
          'This submission has already been reviewed.',
        );
      }
      if (
        dto.status === SubmissionStatus.CHANGES_REQUESTED &&
        !dto.feedback?.trim()
      ) {
        throw new BadRequestException(
          'Feedback is required when requesting changes.',
        );
      }
      const updatedSubmission = await this.prisma.$transaction(
        async (tx) => {
          const updated = await tx.taskSubmission.update({
            where: { id: submissionId },
            data: {
              status: dto.status,
              feedback: dto.feedback?.trim() || null,
              reviewedById: user.sub,
              reviewedAt: new Date(),
            },
          });
          await tx.task.update({
            where: { id: taskId },
            data: {
              status:
        dto.status === SubmissionStatus.APPROVED
                  ? TaskStatus.COMPLETED
                  : TaskStatus.IN_PROGRESS,
            },
          });
          return updated;
        },
      );
      const approved =
        dto.status === SubmissionStatus.APPROVED;
      const notificationSent = await this.sendNotification(
        submission.submittedBy.email,
        approved
          ? `Task approved: ${task.title}`
          : `Changes requested: ${task.title}`,
        `
          <h2>${approved ? 'Task Approved' : 'Changes Requested'}</h2>
          <p>Hello ${this.escapeHtml(submission.submittedBy.name)},</p>
          <p>
            Your submission for
            <strong>${this.escapeHtml(task.title)}</strong>
            has been reviewed.
          </p>
          <p><strong>Result:</strong> ${approved ? 'Approved' : 'Changes Requested'}</p>
          ${
        dto.feedback
              ? `<p><strong>Feedback:</strong></p>
                 <p>${this.escapeHtml(dto.feedback).replace(/\n/g, '<br>')}</p>`
              : ''
          }
          <p>Please log in to OpsMind to view the review.</p>
        `,
      );
      return {
        message: approved
          ? 'Task approved and marked as completed.'
          : 'Changes requested successfully.',
        submission: updatedSubmission,
        notificationSent,
      };
    }
// Update task details - management roles only
    async update(
        id: string,
dto: UpdateTaskDto,
        user: AuthenticatedUser,
    ) {
      if (
        user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN &&
        user.role !== UserRole.MANAGER
      ) {
        throw new ForbiddenException(
          'Employees cannot edit task details.',
        );
      }
      const existing = await this.findOne(id, user);
      if (
        dto.status === TaskStatus.COMPLETED ||
        dto.status === TaskStatus.IN_REVIEW
      ) {
        throw new BadRequestException(
          'Task completion and review status must be changed through the review workflow.',
        );
      }
      if (
        existing.status === TaskStatus.IN_REVIEW &&
dto.status !== undefined
      ) {
        throw new BadRequestException(
          'A task awaiting review cannot have its status changed manually.',
        );
      }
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
          ...(dto.title !== undefined && {
            title: dto.title.trim(),
          }),
          ...(dto.description !== undefined && {
            description: dto.description.trim() || null,
          }),
          ...(dto.status !== undefined && {
            status: dto.status,
          }),
          ...(dto.priority !== undefined && {
            priority: dto.priority,
          }),
          ...(dto.assignedToId !== undefined && {
            assignedToId: dto.assignedToId,
          }),
          ...(dto.dueDate !== undefined && {
            dueDate: dto.dueDate
              ? new Date(dto.dueDate)
              : null,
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
// Delete a task - management roles only
    async remove(id: string, user: AuthenticatedUser) {
      if (
        user.role !== UserRole.OWNER &&
        user.role !== UserRole.ADMIN &&
        user.role !== UserRole.MANAGER
      ) {
        throw new ForbiddenException(
          'Employees cannot delete tasks.',
        );
      }
      await this.findOne(id, user);
      await this.prisma.task.delete({
        where: { id },
      });
      return {
        message: 'Task deleted successfully.',
      };
    }
  }

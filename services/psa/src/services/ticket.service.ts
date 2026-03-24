import { PrismaClient } from "@prisma/client";
import {
  Ticket,
  TicketStatus,
  TicketPriority,
  Activity,
  ActivityType,
  AppError
} from "@dsuperops/shared";
import {
  generateTicketNumber,
  calculateSLADueDate,
  isSLABreached,
  ERROR_CODES,
  TICKET_STATUS_WORKFLOW,
  PRIORITY_SLA_MULTIPLIERS,
  DEFAULT_SLA_TIMES
} from "@dsuperops/shared";

export class TicketService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new ticket
   */
  async createTicket(
    clientId: string,
    title: string,
    description: string,
    priority: TicketPriority,
    createdById: string
  ): Promise<Ticket> {
    try {
      // Verify client exists
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Client not found"
        );
      }

      // Get SLA for this client's contracts
      const contract = await this.prisma.contract.findFirst({
        where: {
          clientId,
          status: "ACTIVE"
        },
        include: {
          sla: true
        }
      });

      const slaDueDate = contract?.sla
        ? calculateSLADueDate(
            new Date(),
            contract.sla.resolutionTimeMinutes,
            contract.sla.businessHoursOnly
          )
        : calculateSLADueDate(
            new Date(),
            DEFAULT_SLA_TIMES.RESOLUTION_TIME,
            true
          );

      const ticket = await this.prisma.ticket.create({
        data: {
          ticketNumber: generateTicketNumber(),
          clientId,
          title,
          description,
          priority,
          status: TicketStatus.NEW,
          createdById,
          slaDueDate,
          slaBreached: false,
          tags: []
        },
        include: {
          client: true,
          createdBy: true,
          assignedTo: true,
          activities: true,
          attachments: true
        }
      });

      // Log creation activity
      await this.prisma.activity.create({
        data: {
          ticketId: ticket.id,
          userId: createdById,
          type: ActivityType.CREATED,
          title: "Ticket created",
          description: `Ticket ${ticket.ticketNumber} created`
        }
      });

      return ticket as unknown as Ticket;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to create ticket",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update ticket details
   */
  async updateTicket(
    ticketId: string,
    updates: Partial<Ticket>,
    userId: string
  ): Promise<Ticket> {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId }
      });

      if (!ticket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Ticket not found"
        );
      }

      // Validate status transition
      if (updates.status && updates.status !== ticket.status) {
        const allowedTransitions = TICKET_STATUS_WORKFLOW[ticket.status as TicketStatus];
        if (!allowedTransitions.includes(updates.status)) {
          throw new AppError(
            ERROR_CODES.INVALID_STATUS_TRANSITION,
            400,
            `Cannot transition from ${ticket.status} to ${updates.status}`
          );
        }
      }

      const updated = await this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
          ...(updates.title && { title: updates.title }),
          ...(updates.description && { description: updates.description }),
          ...(updates.status && { status: updates.status }),
          ...(updates.priority && { priority: updates.priority }),
          ...(updates.status === TicketStatus.CLOSED && { closedAt: new Date() })
        },
        include: {
          client: true,
          createdBy: true,
          assignedTo: true,
          activities: true,
          attachments: true
        }
      });

      // Log update activity
      if (updates.status && updates.status !== ticket.status) {
        await this.prisma.activity.create({
          data: {
            ticketId,
            userId,
            type: ActivityType.STATUS_CHANGED,
            title: `Status changed to ${updates.status}`,
            changes: {
              from: ticket.status,
              to: updates.status
            }
          }
        });
      }

      if (updates.priority && updates.priority !== ticket.priority) {
        await this.prisma.activity.create({
          data: {
            ticketId,
            userId,
            type: ActivityType.PRIORITY_CHANGED,
            title: `Priority changed to ${updates.priority}`,
            changes: {
              from: ticket.priority,
              to: updates.priority
            }
          }
        });
      }

      return updated as unknown as Ticket;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update ticket",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Assign ticket to a user
   */
  async assignTicket(ticketId: string, userId: string, assignedById: string): Promise<Ticket> {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId }
      });

      if (!ticket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Ticket not found"
        );
      }

      // Verify user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "User not found"
        );
      }

      const updated = await this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
          assignedToId: userId,
          status: TicketStatus.IN_PROGRESS
        },
        include: {
          client: true,
          createdBy: true,
          assignedTo: true,
          activities: true,
          attachments: true
        }
      });

      // Log assignment activity
      await this.prisma.activity.create({
        data: {
          ticketId,
          userId: assignedById,
          type: ActivityType.ASSIGNED,
          title: `Assigned to ${user.firstName} ${user.lastName}`,
          description: `Ticket assigned to ${user.email}`
        }
      });

      return updated as unknown as Ticket;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to assign ticket",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Merge two tickets
   */
  async mergeTickets(
    sourceTicketId: string,
    targetTicketId: string,
    userId: string
  ): Promise<Ticket> {
    try {
      const sourceTicket = await this.prisma.ticket.findUnique({
        where: { id: sourceTicketId }
      });

      const targetTicket = await this.prisma.ticket.findUnique({
        where: { id: targetTicketId }
      });

      if (!sourceTicket || !targetTicket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "One or both tickets not found"
        );
      }

      // Merge activities
      await this.prisma.activity.updateMany({
        where: { ticketId: sourceTicketId },
        data: { ticketId: targetTicketId }
      });

      // Update merged ticket status
      await this.prisma.ticket.update({
        where: { id: sourceTicketId },
        data: {
          status: TicketStatus.MERGED,
          relatedTickets: [...(sourceTicket.relatedTickets || []), targetTicketId]
        }
      });

      // Log merge activity
      await this.prisma.activity.create({
        data: {
          ticketId: targetTicketId,
          userId,
          type: ActivityType.MERGED,
          title: `Merged with ticket ${sourceTicket.ticketNumber}`,
          description: `This ticket was merged from ${sourceTicket.ticketNumber}`
        }
      });

      const updated = await this.prisma.ticket.findUnique({
        where: { id: targetTicketId },
        include: {
          client: true,
          createdBy: true,
          assignedTo: true,
          activities: true,
          attachments: true
        }
      });

      return updated as unknown as Ticket;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to merge tickets",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get ticket by ID
   */
  async getTicket(ticketId: string): Promise<Ticket> {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          client: true,
          createdBy: true,
          assignedTo: true,
          activities: true,
          attachments: true
        }
      });

      if (!ticket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Ticket not found"
        );
      }

      return ticket as unknown as Ticket;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch ticket",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Check and update SLA breach status
   */
  async checkSLABreaches(ticketId?: string): Promise<void> {
    try {
      const now = new Date();
      const query = ticketId
        ? { id: ticketId }
        : { status: { not: TicketStatus.CLOSED } };

      const tickets = await this.prisma.ticket.findMany({
        where: query
      });

      for (const ticket of tickets) {
        if (ticket.slaDueDate) {
          const breached = isSLABreached(ticket.slaDueDate, now);
          if (breached !== ticket.slaBreached) {
            await this.prisma.ticket.update({
              where: { id: ticket.id },
              data: { slaBreached: breached }
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking SLA breaches:", error);
    }
  }

  /**
   * Add comment/activity to ticket
   */
  async addComment(
    ticketId: string,
    userId: string,
    message: string
  ): Promise<Activity> {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId }
      });

      if (!ticket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Ticket not found"
        );
      }

      const activity = await this.prisma.activity.create({
        data: {
          ticketId,
          userId,
          type: ActivityType.COMMENTED,
          title: "Comment added",
          description: message
        }
      });

      return activity as unknown as Activity;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to add comment",
        { originalError: String(error) }
      );
    }
  }
}

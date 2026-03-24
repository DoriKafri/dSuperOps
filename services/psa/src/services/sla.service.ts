import { PrismaClient } from "@prisma/client";
import { SLA, AppError, ERROR_CODES, timeUntilSLABreach, formatSLATimeRemaining } from "@dsuperops/shared";
import { calculateSLADueDate, isSLABreached, BUSINESS_HOURS } from "@dsuperops/shared";

export class SLAService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Get SLA for a contract
   */
  async getSLA(contractId: string): Promise<SLA> {
    try {
      const sla = await this.prisma.sla.findUnique({
        where: { contractId }
      });

      if (!sla) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "SLA not found for this contract"
        );
      }

      return sla as unknown as SLA;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch SLA",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update SLA
   */
  async updateSLA(
    contractId: string,
    updates: Partial<SLA>
  ): Promise<SLA> {
    try {
      const sla = await this.prisma.sla.findUnique({
        where: { contractId }
      });

      if (!sla) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "SLA not found for this contract"
        );
      }

      const updated = await this.prisma.sla.update({
        where: { contractId },
        data: {
          ...(updates.responseTimeMinutes && { responseTimeMinutes: updates.responseTimeMinutes }),
          ...(updates.resolutionTimeMinutes && { resolutionTimeMinutes: updates.resolutionTimeMinutes }),
          ...(typeof updates.businessHoursOnly === "boolean" && {
            businessHoursOnly: updates.businessHoursOnly
          }),
          ...(updates.escalationPolicy && { escalationPolicy: updates.escalationPolicy })
        }
      });

      return updated as unknown as SLA;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update SLA",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Calculate SLA due date for a ticket
   */
  calculateSLADueDate(
    startDate: Date,
    slaMinutes: number,
    businessHoursOnly: boolean = true
  ): Date {
    return calculateSLADueDate(startDate, slaMinutes, businessHoursOnly);
  }

  /**
   * Check if SLA is breached
   */
  checkSLABreach(dueDate: Date, currentDate: Date = new Date()): boolean {
    return isSLABreached(dueDate, currentDate);
  }

  /**
   * Get SLA metrics for a ticket
   */
  async getTicketSLAMetrics(ticketId: string): Promise<any> {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          client: {
            include: {
              contracts: {
                include: { sla: true },
                where: { status: "ACTIVE" }
              }
            }
          }
        }
      });

      if (!ticket) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Ticket not found"
        );
      }

      const contract = ticket.client?.contracts?.[0];
      if (!contract?.sla) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "No active SLA found for this ticket's client"
        );
      }

      const now = new Date();
      const breached = ticket.slaDueDate ? isSLABreached(ticket.slaDueDate, now) : false;
      const timeRemaining = ticket.slaDueDate ? timeUntilSLABreach(ticket.slaDueDate, now) : 0;
      const timeRemainingFormatted = ticket.slaDueDate ? formatSLATimeRemaining(ticket.slaDueDate, now) : "N/A";

      const responseTimeExpired = this.calculateSLADueDate(
        ticket.createdAt,
        contract.sla.responseTimeMinutes,
        contract.sla.businessHoursOnly
      );

      const resolutionTimeExpired = ticket.slaDueDate || this.calculateSLADueDate(
        ticket.createdAt,
        contract.sla.resolutionTimeMinutes,
        contract.sla.businessHoursOnly
      );

      return {
        ticketId,
        clientId: ticket.clientId,
        ticketStatus: ticket.status,
        slaResponseTime: contract.sla.responseTimeMinutes,
        slaResolutionTime: contract.sla.resolutionTimeMinutes,
        businessHoursOnly: contract.sla.businessHoursOnly,
        createdAt: ticket.createdAt,
        responseTimeExpires: responseTimeExpired,
        resolutionTimeExpires: resolutionTimeExpired,
        isBreached: breached,
        minutesRemaining: timeRemaining,
        timeRemaining: timeRemainingFormatted,
        escalationPolicy: contract.sla.escalationPolicy
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get SLA metrics",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get all tickets with SLA breaches
   */
  async getBreachedTickets(clientId?: string): Promise<any[]> {
    try {
      const tickets = await this.prisma.ticket.findMany({
        where: {
          ...(clientId && { clientId }),
          slaBreached: true,
          status: { not: "CLOSED" }
        },
        include: {
          client: true,
          assignedTo: true,
          createdBy: true
        },
        orderBy: { slaDueDate: "asc" }
      });

      return tickets.map((ticket) => ({
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        clientId: ticket.clientId,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        slaDueDate: ticket.slaDueDate,
        createdAt: ticket.createdAt,
        assignedTo: ticket.assignedTo?.email,
        timeOverdue: ticket.slaDueDate ? this.calculateTimeOverdue(ticket.slaDueDate) : 0
      }));
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get breached tickets",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Calculate time overdue
   */
  private calculateTimeOverdue(dueDate: Date): number {
    const now = new Date();
    const diffMs = now.getTime() - dueDate.getTime();
    return Math.max(0, Math.floor(diffMs / 60000)); // return minutes
  }

  /**
   * Check if time is within business hours
   */
  isBusinessHours(date: Date = new Date()): boolean {
    const hour = date.getHours();
    const day = date.getDay();
    return hour >= BUSINESS_HOURS.START && hour < BUSINESS_HOURS.END && BUSINESS_HOURS.DAYS.includes(day);
  }

  /**
   * Calculate business hours between two dates
   */
  calculateBusinessHours(startDate: Date, endDate: Date): number {
    let current = new Date(startDate);
    let businessHours = 0;

    while (current < endDate) {
      const hour = current.getHours();
      const day = current.getDay();

      if (
        hour >= BUSINESS_HOURS.START &&
        hour < BUSINESS_HOURS.END &&
        BUSINESS_HOURS.DAYS.includes(day)
      ) {
        businessHours++;
      }

      current.setHours(current.getHours() + 1);
    }

    return businessHours;
  }

  /**
   * Get SLA violations report
   */
  async getSLAViolationsReport(
    clientId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<any> {
    try {
      const closedTickets = await this.prisma.ticket.findMany({
        where: {
          ...(clientId && { clientId }),
          status: "CLOSED",
          ...(startDate && { closedAt: { gte: startDate } }),
          ...(endDate && { closedAt: { lte: endDate } })
        },
        include: {
          client: true
        }
      });

      const violations = closedTickets.filter((t) => t.slaBreached);

      return {
        totalTickets: closedTickets.length,
        violations: violations.length,
        violationRate: closedTickets.length > 0 ? ((violations.length / closedTickets.length) * 100).toFixed(2) : 0,
        violationsByClient: this.groupByClient(violations),
        violationsByPriority: this.groupByPriority(violations)
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get SLA violations report",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Group violations by client
   */
  private groupByClient(tickets: any[]): Record<string, number> {
    return tickets.reduce((acc, ticket) => {
      const clientName = ticket.client?.name || "Unknown";
      acc[clientName] = (acc[clientName] || 0) + 1;
      return acc;
    }, {});
  }

  /**
   * Group violations by priority
   */
  private groupByPriority(tickets: any[]): Record<string, number> {
    return tickets.reduce((acc, ticket) => {
      acc[ticket.priority] = (acc[ticket.priority] || 0) + 1;
      return acc;
    }, {});
  }
}

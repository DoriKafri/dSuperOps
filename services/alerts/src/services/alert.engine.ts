import { PrismaClient } from "@prisma/client";
import { Alert, AlertSeverity, AlertStatus, TicketPriority, AppError, ERROR_CODES, ALERT_COOLOFF_PERIODS } from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

export class AlertEngine {
  private prisma: PrismaClient;
  private processingQueue: Map<string, number> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Process incoming alert
   */
  async processAlert(
    assetId: string,
    clientId: string,
    title: string,
    description: string,
    severity: AlertSeverity,
    threshold?: number,
    currentValue?: number
  ): Promise<Alert> {
    try {
      // Check for cooloff period
      const cooloffKey = `${assetId}:${title}`;
      const lastProcessed = this.processingQueue.get(cooloffKey);
      const cooloffMinutes = ALERT_COOLOFF_PERIODS[severity];

      if (lastProcessed) {
        const timeSinceLastAlert = Date.now() - lastProcessed;
        if (timeSinceLastAlert < cooloffMinutes * 60 * 1000) {
          console.log(`Alert ${cooloffKey} is in cooloff period, skipping`);
          throw new AppError(
            ERROR_CODES.CONFLICT,
            429,
            "Alert is in cooloff period"
          );
        }
      }

      // Check for existing active alert
      const existingAlert = await this.prisma.alert.findFirst({
        where: {
          assetId,
          title,
          status: AlertStatus.ACTIVE
        }
      });

      if (existingAlert) {
        // Update existing alert
        const updated = await this.prisma.alert.update({
          where: { id: existingAlert.id },
          data: {
            currentValue,
            updatedAt: new Date()
          }
        });

        return updated as unknown as Alert;
      }

      // Create new alert
      const alert = await this.prisma.alert.create({
        data: {
          assetId,
          clientId,
          title,
          description,
          severity,
          status: AlertStatus.ACTIVE,
          threshold,
          currentValue,
          autoCreatedTicket: false,
          metadata: {}
        }
      });

      // Record processing time
      this.processingQueue.set(cooloffKey, Date.now());

      // Check escalation conditions
      await this.checkEscalation(alert.id);

      // Check if ticket should be auto-created
      if (severity === AlertSeverity.CRITICAL) {
        await this.autoCreateTicket(alert.id);
      }

      return alert as unknown as Alert;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to process alert",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Check escalation policy
   */
  private async checkEscalation(alertId: string): Promise<void> {
    try {
      const alert = await this.prisma.alert.findUnique({
        where: { id: alertId }
      });

      if (!alert) return;

      const asset = await this.prisma.asset.findUnique({
        where: { id: alert.assetId }
      });

      if (!asset) return;

      const client = await this.prisma.client.findUnique({
        where: { id: alert.clientId }
      });

      if (!client) return;

      // Get SLA for escalation policy
      const contract = await this.prisma.contract.findFirst({
        where: {
          clientId: alert.clientId,
          status: "ACTIVE"
        },
        include: { sla: true }
      });

      if (!contract?.sla?.escalationPolicy) {
        console.log("No escalation policy found for alert");
        return;
      }

      const policy = contract.sla.escalationPolicy as any;

      // Check if escalation is needed
      const timeSinceCreated = Date.now() - alert.createdAt.getTime();
      const minutesSinceCreated = Math.floor(timeSinceCreated / 60000);

      if (
        policy.level1?.afterMinutes &&
        minutesSinceCreated >= policy.level1.afterMinutes
      ) {
        await this.escalateAlert(alertId, 1);
      } else if (
        policy.level2?.afterMinutes &&
        minutesSinceCreated >= policy.level2.afterMinutes
      ) {
        await this.escalateAlert(alertId, 2);
      } else if (
        policy.level3?.afterMinutes &&
        minutesSinceCreated >= policy.level3.afterMinutes
      ) {
        await this.escalateAlert(alertId, 3);
      }
    } catch (error) {
      console.error("Error checking escalation:", error);
    }
  }

  /**
   * Escalate alert
   */
  async escalateAlert(alertId: string, level: number = 1): Promise<Alert> {
    try {
      const alert = await this.prisma.alert.findUnique({
        where: { id: alertId }
      });

      if (!alert) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Alert not found"
        );
      }

      const updated = await this.prisma.alert.update({
        where: { id: alertId },
        data: {
          status: AlertStatus.ESCALATED,
          metadata: {
            ...(alert.metadata as any),
            escalationLevel: level,
            escalatedAt: new Date().toISOString()
          }
        }
      });

      console.log(`Alert ${alertId} escalated to level ${level}`);

      // Create ticket if not already created
      if (!alert.ticketId && alert.severity === AlertSeverity.CRITICAL) {
        await this.autoCreateTicket(alertId);
      }

      return updated as unknown as Alert;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to escalate alert",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Auto-create ticket from alert
   */
  private async autoCreateTicket(alertId: string): Promise<void> {
    try {
      const alert = await this.prisma.alert.findUnique({
        where: { id: alertId }
      });

      if (!alert || alert.ticketId) return;

      // Get default user (first admin)
      const user = await this.prisma.user.findFirst({
        where: { role: "ADMIN" }
      });

      if (!user) {
        console.log("No admin user found for auto-ticket creation");
        return;
      }

      // Create ticket
      const ticket = await this.prisma.ticket.create({
        data: {
          ticketNumber: `TKT-${Date.now()}`,
          clientId: alert.clientId,
          title: `[ALERT] ${alert.title}`,
          description: alert.description || `Alert triggered: ${alert.title}`,
          priority: this.getSeverityAsPriority(alert.severity),
          status: "NEW",
          createdById: user.id,
          slaDueDate: new Date(),
          slaBreached: false,
          tags: ["auto-created", "alert"]
        }
      });

      // Link ticket to alert
      await this.prisma.alert.update({
        where: { id: alertId },
        data: {
          ticketId: ticket.id,
          autoCreatedTicket: true
        }
      });

      console.log(`Auto-created ticket ${ticket.id} from alert ${alertId}`);
    } catch (error) {
      console.error("Error auto-creating ticket:", error);
    }
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string, userId: string): Promise<Alert> {
    try {
      const alert = await this.prisma.alert.findUnique({
        where: { id: alertId }
      });

      if (!alert) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Alert not found"
        );
      }

      const updated = await this.prisma.alert.update({
        where: { id: alertId },
        data: {
          status: AlertStatus.ACKNOWLEDGED,
          acknowledgedAt: new Date(),
          acknowledgedBy: userId
        }
      });

      return updated as unknown as Alert;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to acknowledge alert",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: string): Promise<Alert> {
    try {
      const alert = await this.prisma.alert.findUnique({
        where: { id: alertId }
      });

      if (!alert) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Alert not found"
        );
      }

      const updated = await this.prisma.alert.update({
        where: { id: alertId },
        data: {
          status: AlertStatus.RESOLVED,
          resolvedAt: new Date()
        }
      });

      return updated as unknown as Alert;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to resolve alert",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get active alerts for a client
   */
  async getActiveAlerts(clientId: string, severity?: AlertSeverity): Promise<Alert[]> {
    try {
      const alerts = await this.prisma.alert.findMany({
        where: {
          clientId,
          status: AlertStatus.ACTIVE,
          ...(severity && { severity })
        },
        orderBy: { createdAt: "desc" }
      });

      return alerts as unknown as Alert[];
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get active alerts",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get alert history
   */
  async getAlertHistory(
    clientId: string,
    days: number = 7,
    skip: number = 0,
    take: number = 50
  ): Promise<{ data: Alert[]; total: number }> {
    try {
      const since = new Date();
      since.setDate(since.getDate() - days);

      const [data, total] = await Promise.all([
        this.prisma.alert.findMany({
          where: {
            clientId,
            createdAt: { gte: since }
          },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.alert.count({
          where: {
            clientId,
            createdAt: { gte: since }
          }
        })
      ]);

      return {
        data: data as unknown as Alert[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get alert history",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get alert statistics
   */
  async getAlertStats(clientId: string): Promise<any> {
    try {
      const [total, active, critical, warning, info] = await Promise.all([
        this.prisma.alert.count({ where: { clientId } }),
        this.prisma.alert.count({
          where: { clientId, status: AlertStatus.ACTIVE }
        }),
        this.prisma.alert.count({
          where: { clientId, severity: AlertSeverity.CRITICAL }
        }),
        this.prisma.alert.count({
          where: { clientId, severity: AlertSeverity.WARNING }
        }),
        this.prisma.alert.count({
          where: { clientId, severity: AlertSeverity.INFO }
        })
      ]);

      return {
        clientId,
        total,
        active,
        critical,
        warning,
        info,
        avgResolutionTime: await this.calculateAvgResolutionTime(clientId)
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get alert statistics",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Calculate average resolution time
   */
  private async calculateAvgResolutionTime(clientId: string): Promise<number> {
    try {
      const resolvedAlerts = await this.prisma.alert.findMany({
        where: {
          clientId,
          status: AlertStatus.RESOLVED,
          resolvedAt: { not: null }
        }
      });

      if (resolvedAlerts.length === 0) return 0;

      const totalTime = resolvedAlerts.reduce((sum, alert) => {
        if (!alert.resolvedAt) return sum;
        const duration = alert.resolvedAt.getTime() - alert.createdAt.getTime();
        return sum + duration;
      }, 0);

      return Math.floor(totalTime / resolvedAlerts.length / 60000); // return minutes
    } catch (error) {
      console.error("Error calculating avg resolution time:", error);
      return 0;
    }
  }

  /**
   * Convert alert severity to ticket priority
   */
  private getSeverityAsPriority(severity: AlertSeverity): TicketPriority {
    switch (severity) {
      case AlertSeverity.CRITICAL:
        return TicketPriority.CRITICAL;
      case AlertSeverity.WARNING:
        return TicketPriority.HIGH;
      case AlertSeverity.INFO:
        return TicketPriority.MEDIUM;
      default:
        return TicketPriority.MEDIUM;
    }
  }
}

import { PrismaClient } from "@prisma/client";
import { NotificationChannel, NotificationPayload, AppError, ERROR_CODES, NOTIFICATION_RETRY } from "@dsuperops/shared";
import * as nodemailer from "nodemailer";
import { v4 as uuidv4 } from "uuid";

export class NotificationService {
  private prisma: PrismaClient;
  private emailTransporter: nodemailer.Transporter | null = null;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.initializeEmailTransporter();
  }

  /**
   * Initialize email transporter
   */
  private initializeEmailTransporter(): void {
    try {
      if (
        process.env.SMTP_HOST &&
        process.env.SMTP_PORT &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS
      ) {
        this.emailTransporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT),
          secure: process.env.SMTP_SECURE === "true",
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        console.log("Email transporter initialized");
      } else {
        console.warn("Email configuration not fully set, email notifications disabled");
      }
    } catch (error) {
      console.error("Error initializing email transporter:", error);
    }
  }

  /**
   * Send notification through specified channel
   */
  async sendNotification(payload: NotificationPayload): Promise<{ success: boolean; messageId: string }> {
    try {
      const messageId = uuidv4();

      switch (payload.channel) {
        case NotificationChannel.EMAIL:
          await this.sendEmailNotification(payload);
          break;
        case NotificationChannel.SLACK:
          await this.sendSlackNotification(payload);
          break;
        case NotificationChannel.WEBHOOK:
          await this.sendWebhookNotification(payload);
          break;
        case NotificationChannel.SMS:
          await this.sendSMSNotification(payload);
          break;
        case NotificationChannel.IN_APP:
          await this.sendInAppNotification(payload);
          break;
        default:
          throw new AppError(
            ERROR_CODES.INVALID_INPUT,
            400,
            `Unknown notification channel: ${payload.channel}`
          );
      }

      return { success: true, messageId };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        500,
        "Failed to send notification",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(payload: NotificationPayload): Promise<void> {
    try {
      if (!this.emailTransporter) {
        console.warn("Email transporter not configured");
        return;
      }

      // Get user email
      const user = await this.prisma.user.findUnique({
        where: { id: payload.userId }
      });

      if (!user) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "User not found"
        );
      }

      const destination = payload.destination || user.email;

      const htmlContent = `
        <h2>${payload.title}</h2>
        <p>${payload.message}</p>
        ${payload.actionUrl ? `<a href="${payload.actionUrl}">View Details</a>` : ""}
      `;

      await this.emailTransporter.sendMail({
        from: process.env.SMTP_FROM || "noreply@dsuperops.com",
        to: destination,
        subject: payload.title,
        html: htmlContent,
        text: payload.message
      });

      console.log(`Email sent to ${destination}`);
    } catch (error) {
      console.error("Error sending email notification:", error);
      throw error;
    }
  }

  /**
   * Send Slack notification
   */
  private async sendSlackNotification(payload: NotificationPayload): Promise<void> {
    try {
      const webhookUrl = payload.destination || process.env.SLACK_WEBHOOK_URL;

      if (!webhookUrl) {
        console.warn("Slack webhook URL not configured");
        return;
      }

      const message = {
        text: payload.title,
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*${payload.title}*\n${payload.message}`
            }
          },
          ...(payload.actionUrl
            ? [
                {
                  type: "actions",
                  elements: [
                    {
                      type: "button",
                      text: {
                        type: "plain_text",
                        text: "View Details"
                      },
                      url: payload.actionUrl
                    }
                  ]
                }
              ]
            : [])
        ]
      };

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.statusText}`);
      }

      console.log("Slack notification sent");
    } catch (error) {
      console.error("Error sending Slack notification:", error);
      throw error;
    }
  }

  /**
   * Send webhook notification
   */
  private async sendWebhookNotification(payload: NotificationPayload): Promise<void> {
    try {
      if (!payload.destination) {
        throw new AppError(
          ERROR_CODES.INVALID_INPUT,
          400,
          "Webhook URL is required for webhook notifications"
        );
      }

      const body = {
        userId: payload.userId,
        title: payload.title,
        message: payload.message,
        timestamp: new Date().toISOString(),
        metadata: payload.metadata
      };

      const response = await fetch(payload.destination, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        timeout: 5000
      });

      if (!response.ok) {
        throw new Error(`Webhook returned status ${response.status}`);
      }

      console.log("Webhook notification sent");
    } catch (error) {
      console.error("Error sending webhook notification:", error);
      throw error;
    }
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(payload: NotificationPayload): Promise<void> {
    try {
      console.log(
        "SMS notification (placeholder):",
        payload.title,
        payload.message
      );
      // TODO: Integrate with SMS provider (Twilio, etc.)
    } catch (error) {
      console.error("Error sending SMS notification:", error);
      throw error;
    }
  }

  /**
   * Send in-app notification
   */
  private async sendInAppNotification(payload: NotificationPayload): Promise<void> {
    try {
      // Store in database for in-app delivery
      await this.prisma.inAppNotification.create({
        data: {
          userId: payload.userId,
          title: payload.title,
          message: payload.message,
          actionUrl: payload.actionUrl,
          read: false,
          metadata: payload.metadata || {}
        }
      });

      console.log("In-app notification stored");
    } catch (error) {
      console.error("Error creating in-app notification:", error);
      throw error;
    }
  }

  /**
   * Get user notification preferences
   */
  async getUserPreferences(userId: string): Promise<any[]> {
    try {
      const preferences = await this.prisma.notificationPreference.findMany({
        where: { userId }
      });

      return preferences;
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get notification preferences",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update notification preference
   */
  async updatePreference(
    userId: string,
    channel: NotificationChannel,
    enabled: boolean,
    destination?: string
  ): Promise<any> {
    try {
      let preference = await this.prisma.notificationPreference.findFirst({
        where: { userId, channel }
      });

      if (preference) {
        preference = await this.prisma.notificationPreference.update({
          where: { id: preference.id },
          data: { enabled, destination }
        });
      } else {
        preference = await this.prisma.notificationPreference.create({
          data: {
            userId,
            channel,
            enabled,
            destination: destination || ""
          }
        });
      }

      return preference;
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update notification preference",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get in-app notifications
   */
  async getInAppNotifications(
    userId: string,
    unreadOnly: boolean = false,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: any[]; total: number }> {
    try {
      const [data, total] = await Promise.all([
        this.prisma.inAppNotification.findMany({
          where: {
            userId,
            ...(unreadOnly && { read: false })
          },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.inAppNotification.count({
          where: {
            userId,
            ...(unreadOnly && { read: false })
          }
        })
      ]);

      return { data, total };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get in-app notifications",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      await this.prisma.inAppNotification.update({
        where: { id: notificationId },
        data: { read: true, readAt: new Date() }
      });
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to mark notification as read",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Send batch notifications
   */
  async sendBatch(payloads: NotificationPayload[]): Promise<any[]> {
    const results = [];

    for (const payload of payloads) {
      try {
        const result = await this.sendNotification(payload);
        results.push({ success: true, ...result });
      } catch (error) {
        results.push({
          success: false,
          error: String(error)
        });
      }
    }

    return results;
  }
}

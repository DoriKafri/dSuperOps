import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError, NotificationChannel, NotificationPayload } from "@dsuperops/shared";

import { NotificationService } from "./services/notification.service";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.NOTIFICATIONS_SERVICE_PORT || 4005;

const notificationService = new NotificationService(prisma);

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "notifications",
    timestamp: new Date().toISOString()
  });
});

// ============ NOTIFICATION ROUTES ============

/**
 * Send notification
 * POST /notifications/send
 */
app.post("/notifications/send", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload: NotificationPayload = req.body;

    if (!payload.userId || !payload.title || !payload.message || !payload.channel) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const result = await notificationService.sendNotification(payload);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Send batch notifications
 * POST /notifications/batch
 */
app.post("/notifications/batch", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { notifications } = req.body;

    if (!Array.isArray(notifications)) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "notifications must be an array"
      });
    }

    const results = await notificationService.sendBatch(notifications);
    res.status(201).json({ results });
  } catch (error) {
    next(error);
  }
});

/**
 * Get notification preferences
 * GET /notifications/preferences/:userId
 */
app.get(
  "/notifications/preferences/:userId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const preferences = await notificationService.getUserPreferences(req.params.userId);
      res.json(preferences);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Update notification preference
 * PUT /notifications/preferences/:userId/:channel
 */
app.put(
  "/notifications/preferences/:userId/:channel",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { enabled, destination } = req.body;

      if (typeof enabled !== "boolean") {
        return res.status(400).json({
          code: "VALIDATION_ERROR",
          message: "enabled must be a boolean"
        });
      }

      const preference = await notificationService.updatePreference(
        req.params.userId,
        req.params.channel as NotificationChannel,
        enabled,
        destination
      );

      res.json(preference);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get in-app notifications
 * GET /notifications/in-app/:userId
 */
app.get(
  "/notifications/in-app/:userId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const unreadOnly = req.query.unread === "true";
      const skip = parseInt(req.query.skip as string) || 0;
      const take = parseInt(req.query.take as string) || 20;

      const result = await notificationService.getInAppNotifications(
        req.params.userId,
        unreadOnly,
        skip,
        take
      );

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Mark notification as read
 * POST /notifications/in-app/:id/read
 */
app.post(
  "/notifications/in-app/:id/read",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await notificationService.markAsRead(req.params.id);
      res.json({ status: "ok", message: "Notification marked as read" });
    } catch (error) {
      next(error);
    }
  }
);

// ============ ERROR HANDLING ============

app.use((error: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", error);

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      code: error.code,
      message: error.message,
      details: error.details
    });
  }

  res.status(500).json({
    code: "INTERNAL_ERROR",
    message: "Internal server error",
    details: process.env.NODE_ENV === "development" ? error.message : undefined
  });
});

// ============ SERVER ============

const server = app.listen(port, () => {
  console.log(`Notifications Service listening on port ${port}`);
  console.log("Environment:", process.env.NODE_ENV || "development");
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});

export default app;

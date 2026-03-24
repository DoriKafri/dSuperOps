import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError, AlertSeverity } from "@dsuperops/shared";

import { AlertEngine } from "./services/alert.engine";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.ALERTS_SERVICE_PORT || 4004;

const alertEngine = new AlertEngine(prisma);

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "alerts",
    timestamp: new Date().toISOString()
  });
});

// ============ ALERT ROUTES ============

/**
 * Process alert
 * POST /alerts
 */
app.post("/alerts", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      assetId,
      clientId,
      title,
      description,
      severity,
      threshold,
      currentValue
    } = req.body;

    if (!assetId || !clientId || !title || !severity) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const alert = await alertEngine.processAlert(
      assetId,
      clientId,
      title,
      description || "",
      severity,
      threshold,
      currentValue
    );

    res.status(201).json(alert);
  } catch (error) {
    next(error);
  }
});

/**
 * Get active alerts
 * GET /alerts/active
 */
app.get("/alerts/active", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const severity = req.query.severity as AlertSeverity | undefined;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const alerts = await alertEngine.getActiveAlerts(clientId, severity);
    res.json(alerts);
  } catch (error) {
    next(error);
  }
});

/**
 * Get alert history
 * GET /alerts/history
 */
app.get("/alerts/history", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const days = parseInt(req.query.days as string) || 7;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 50;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const result = await alertEngine.getAlertHistory(clientId, days, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Acknowledge alert
 * POST /alerts/:id/acknowledge
 */
app.post(
  "/alerts/:id/acknowledge",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({
          code: "VALIDATION_ERROR",
          message: "userId is required"
        });
      }

      const alert = await alertEngine.acknowledgeAlert(req.params.id, userId);
      res.json(alert);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Resolve alert
 * POST /alerts/:id/resolve
 */
app.post(
  "/alerts/:id/resolve",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const alert = await alertEngine.resolveAlert(req.params.id);
      res.json(alert);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Escalate alert
 * POST /alerts/:id/escalate
 */
app.post(
  "/alerts/:id/escalate",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { level } = req.body;
      const alert = await alertEngine.escalateAlert(
        req.params.id,
        level || 1
      );
      res.json(alert);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get alert statistics
 * GET /alerts/stats/:clientId
 */
app.get(
  "/alerts/stats/:clientId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await alertEngine.getAlertStats(req.params.clientId);
      res.json(stats);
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
  console.log(`Alert Service listening on port ${port}`);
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

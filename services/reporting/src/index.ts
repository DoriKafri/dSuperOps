import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError } from "@dsuperops/shared";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.REPORTING_SERVICE_PORT || 4007;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "reporting",
    timestamp: new Date().toISOString()
  });
});

// ============ REPORTING ROUTES ============

/**
 * Get ticket report
 * GET /reports/tickets
 */
app.get("/reports/tickets", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string | undefined;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

    const where: any = {};
    if (clientId) where.clientId = clientId;
    if (startDate) where.createdAt = { gte: startDate };
    if (endDate) {
      where.createdAt = { ...where.createdAt, lte: endDate };
    }

    const [total, closed, open, avgResolutionTime] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.count({ where: { ...where, status: "CLOSED" } }),
      prisma.ticket.count({ where: { ...where, status: { not: "CLOSED" } } }),
      getAvgResolutionTime(prisma, where)
    ]);

    res.json({
      period: { startDate, endDate },
      total,
      closed,
      open,
      closureRate: total > 0 ? ((closed / total) * 100).toFixed(2) : 0,
      avgResolutionTimeHours: (avgResolutionTime / 60).toFixed(2)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get asset report
 * GET /reports/assets
 */
app.get("/reports/assets", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const [total, online, offline, maintenance] = await Promise.all([
      prisma.asset.count({ where: { clientId } }),
      prisma.asset.count({ where: { clientId, status: "ONLINE" } }),
      prisma.asset.count({ where: { clientId, status: "OFFLINE" } }),
      prisma.asset.count({ where: { clientId, status: "MAINTENANCE" } })
    ]);

    res.json({
      clientId,
      total,
      online,
      offline,
      maintenance,
      uptime: total > 0 ? ((online / total) * 100).toFixed(2) : 0
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get alert report
 * GET /reports/alerts
 */
app.get("/reports/alerts", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const days = parseInt(req.query.days as string) || 30;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const [total, critical, warning, info] = await Promise.all([
      prisma.alert.count({
        where: { clientId, createdAt: { gte: since } }
      }),
      prisma.alert.count({
        where: { clientId, createdAt: { gte: since }, severity: "CRITICAL" }
      }),
      prisma.alert.count({
        where: { clientId, createdAt: { gte: since }, severity: "WARNING" }
      }),
      prisma.alert.count({
        where: { clientId, createdAt: { gte: since }, severity: "INFO" }
      })
    ]);

    res.json({
      clientId,
      days,
      total,
      critical,
      warning,
      info
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get SLA report
 * GET /reports/sla
 */
app.get("/reports/sla", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;

    const closedTickets = await prisma.ticket.findMany({
      where: { clientId, status: "CLOSED" },
      select: { slaBreached: true }
    });

    const breached = closedTickets.filter((t) => t.slaBreached).length;

    res.json({
      clientId,
      totalClosedTickets: closedTickets.length,
      slaBreaches: breached,
      slaCompliance:
        closedTickets.length > 0
          ? (((closedTickets.length - breached) / closedTickets.length) * 100).toFixed(2)
          : 0
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get client summary report
 * GET /reports/clients/:clientId
 */
app.get(
  "/reports/clients/:clientId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const clientId = req.params.clientId;

      const [ticketStats, assetStats, alertStats] = await Promise.all([
        getTicketStats(prisma, clientId),
        getAssetStats(prisma, clientId),
        getAlertStats(prisma, clientId)
      ]);

      res.json({
        clientId,
        tickets: ticketStats,
        assets: assetStats,
        alerts: alertStats
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get dashboard summary
 * GET /reports/dashboard
 */
app.get("/reports/dashboard", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalClients, totalTickets, totalAssets, totalAlerts] = await Promise.all([
      prisma.client.count(),
      prisma.ticket.count(),
      prisma.asset.count(),
      prisma.alert.count({ where: { status: "ACTIVE" } })
    ]);

    res.json({
      summary: {
        totalClients,
        totalTickets,
        totalAssets,
        activeAlerts: totalAlerts
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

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

// ============ HELPERS ============

async function getAvgResolutionTime(prisma: PrismaClient, where: any): Promise<number> {
  try {
    const tickets = await prisma.ticket.findMany({
      where: { ...where, status: "CLOSED", closedAt: { not: null } },
      select: { createdAt: true, closedAt: true }
    });

    if (tickets.length === 0) return 0;

    const totalTime = tickets.reduce((sum, ticket) => {
      if (!ticket.closedAt) return sum;
      return sum + (ticket.closedAt.getTime() - ticket.createdAt.getTime());
    }, 0);

    return Math.floor(totalTime / tickets.length / 60000); // minutes
  } catch (error) {
    return 0;
  }
}

async function getTicketStats(prisma: PrismaClient, clientId: string): Promise<any> {
  const [total, open, closed] = await Promise.all([
    prisma.ticket.count({ where: { clientId } }),
    prisma.ticket.count({ where: { clientId, status: { not: "CLOSED" } } }),
    prisma.ticket.count({ where: { clientId, status: "CLOSED" } })
  ]);

  return { total, open, closed };
}

async function getAssetStats(prisma: PrismaClient, clientId: string): Promise<any> {
  const [total, online, offline] = await Promise.all([
    prisma.asset.count({ where: { clientId } }),
    prisma.asset.count({ where: { clientId, status: "ONLINE" } }),
    prisma.asset.count({ where: { clientId, status: "OFFLINE" } })
  ]);

  return { total, online, offline };
}

async function getAlertStats(prisma: PrismaClient, clientId: string): Promise<any> {
  const [total, active, critical] = await Promise.all([
    prisma.alert.count({ where: { clientId } }),
    prisma.alert.count({ where: { clientId, status: "ACTIVE" } }),
    prisma.alert.count({ where: { clientId, severity: "CRITICAL" } })
  ]);

  return { total, active, critical };
}

// ============ SERVER ============

const server = app.listen(port, () => {
  console.log(`Reporting Service listening on port ${port}`);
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

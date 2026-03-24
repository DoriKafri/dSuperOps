import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError, RunbookStatus } from "@dsuperops/shared";

import { RunbookEngine } from "./services/runbook.engine";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.RUNBOOKS_SERVICE_PORT || 4006;

const runbookEngine = new RunbookEngine(prisma);

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "runbooks",
    timestamp: new Date().toISOString()
  });
});

// ============ RUNBOOK ROUTES ============

/**
 * Create runbook
 * POST /runbooks
 */
app.post("/runbooks", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, steps, tags, createdById } = req.body;

    if (!name || !description || !createdById || !Array.isArray(steps)) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const runbook = await runbookEngine.createRunbook(
      name,
      description,
      steps,
      tags || [],
      createdById
    );

    res.status(201).json(runbook);
  } catch (error) {
    next(error);
  }
});

/**
 * Get runbook
 * GET /runbooks/:id
 */
app.get("/runbooks/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const runbook = await runbookEngine.getRunbook(req.params.id);
    res.json(runbook);
  } catch (error) {
    next(error);
  }
});

/**
 * List runbooks
 * GET /runbooks
 */
app.get("/runbooks", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as RunbookStatus | undefined;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 20;

    const result = await runbookEngine.listRunbooks(status, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Publish runbook
 * POST /runbooks/:id/publish
 */
app.post(
  "/runbooks/:id/publish",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const runbook = await runbookEngine.publishRunbook(req.params.id);
      res.json(runbook);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Execute runbook
 * POST /runbooks/:id/execute
 */
app.post(
  "/runbooks/:id/execute",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { triggeredById } = req.body;

      if (!triggeredById) {
        return res.status(400).json({
          code: "VALIDATION_ERROR",
          message: "triggeredById is required"
        });
      }

      const execution = await runbookEngine.executeRunbook(
        req.params.id,
        triggeredById
      );

      res.status(201).json(execution);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get execution
 * GET /executions/:id
 */
app.get(
  "/executions/:id",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const execution = await runbookEngine.getExecution(req.params.id);
      res.json(execution);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get execution history
 * GET /runbooks/:id/executions
 */
app.get(
  "/runbooks/:id/executions",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const skip = parseInt(req.query.skip as string) || 0;
      const take = parseInt(req.query.take as string) || 20;

      const result = await runbookEngine.getExecutionHistory(
        req.params.id,
        skip,
        take
      );

      res.json(result);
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
  console.log(`Runbook Service listening on port ${port}`);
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

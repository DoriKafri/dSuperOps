import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError } from "@dsuperops/shared";
import * as http from "http";
import * as WebSocket from "ws";

import { AssetService } from "./services/asset.service";
import { AgentService } from "./services/agent.service";
import { PatchService } from "./services/patch.service";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.RMM_SERVICE_PORT || 4003;

// Middleware
app.use(cors());
app.use(express.json());

// Services
const assetService = new AssetService(prisma);
const agentService = new AgentService(prisma);
const patchService = new PatchService(prisma);

// WebSocket client tracking
const wsClients = new Map<string, WebSocket.WebSocket>();

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "rmm",
    timestamp: new Date().toISOString(),
    wsClients: wsClients.size
  });
});

// ============ ASSET ROUTES ============

/**
 * Register asset
 * POST /assets
 */
app.post("/assets", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clientId, name, type, serial, model, macAddress, os } = req.body;

    if (!clientId || !name || !type) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const asset = await assetService.registerAsset(
      clientId,
      name,
      type,
      serial,
      model,
      macAddress,
      os
    );

    res.status(201).json(asset);
  } catch (error) {
    next(error);
  }
});

/**
 * Get asset
 * GET /assets/:id
 */
app.get("/assets/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await assetService.getAsset(req.params.id);
    res.json(asset);
  } catch (error) {
    next(error);
  }
});

/**
 * Update asset
 * PATCH /assets/:id
 */
app.patch("/assets/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await assetService.updateAsset(req.params.id, req.body);
    res.json(asset);
  } catch (error) {
    next(error);
  }
});

/**
 * List assets
 * GET /assets
 */
app.get("/assets", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const type = req.query.type as string | undefined;
    const status = req.query.status as string | undefined;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 20;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const result = await assetService.listAssets(clientId, type, status, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Report telemetry
 * POST /assets/:id/telemetry
 */
app.post("/assets/:id/telemetry", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      cpuUsage,
      memoryUsage,
      diskUsage,
      temperature,
      diskReadMBps,
      diskWriteMBps,
      networkInMbps,
      networkOutMbps,
      processCount
    } = req.body;

    if (typeof cpuUsage !== "number" || typeof memoryUsage !== "number" || typeof diskUsage !== "number") {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "cpuUsage, memoryUsage, and diskUsage are required"
      });
    }

    const telemetry = await assetService.reportTelemetry(
      req.params.id,
      cpuUsage,
      memoryUsage,
      diskUsage,
      temperature,
      diskReadMBps,
      diskWriteMBps,
      networkInMbps,
      networkOutMbps,
      processCount
    );

    // Broadcast telemetry update to WebSocket clients
    broadcastTelemetry(req.params.id, telemetry);

    res.status(201).json(telemetry);
  } catch (error) {
    next(error);
  }
});

/**
 * Get telemetry history
 * GET /assets/:id/telemetry
 */
app.get("/assets/:id/telemetry", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const hours = parseInt(req.query.hours as string) || 24;
    const limit = parseInt(req.query.limit as string) || 100;

    const telemetry = await assetService.getTelemetryHistory(req.params.id, hours, limit);
    res.json(telemetry);
  } catch (error) {
    next(error);
  }
});

// ============ AGENT ROUTES ============

/**
 * Register agent
 * POST /agents
 */
app.post("/agents", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { assetId, clientId, version } = req.body;

    if (!assetId || !clientId || !version) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const agent = await agentService.registerAgent(assetId, clientId, version);
    res.status(201).json(agent);
  } catch (error) {
    next(error);
  }
});

/**
 * Get agent
 * GET /agents/:assetId
 */
app.get("/agents/:assetId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = await agentService.getAgent(req.params.assetId);
    res.json(agent);
  } catch (error) {
    next(error);
  }
});

/**
 * Process heartbeat
 * POST /agents/:assetId/heartbeat
 */
app.post("/agents/:assetId/heartbeat", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = await agentService.processHeartbeat(req.params.assetId);
    res.json(agent);
  } catch (error) {
    next(error);
  }
});

/**
 * List agents
 * GET /agents
 */
app.get("/agents", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const status = req.query.status as string | undefined;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 20;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const result = await agentService.listAgents(clientId, status, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Dispatch command
 * POST /agents/:assetId/command
 */
app.post("/agents/:assetId/command", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, data } = req.body;

    if (!type) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Command type is required"
      });
    }

    const result = await agentService.dispatchCommand(req.params.assetId, type, data || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Get agent stats
 * GET /agents/stats/:clientId
 */
app.get("/agents/stats/:clientId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await agentService.getAgentStats(req.params.clientId);
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

// ============ PATCH ROUTES ============

/**
 * Create patch policy
 * POST /patches/policies
 */
app.post("/patches/policies", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      clientId,
      name,
      operatingSystem,
      autoApprove,
      description,
      deploymentSchedule
    } = req.body;

    if (!clientId || !name || !operatingSystem) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const policy = await patchService.createPatchPolicy(
      clientId,
      name,
      operatingSystem,
      autoApprove || false,
      description,
      deploymentSchedule
    );

    res.status(201).json(policy);
  } catch (error) {
    next(error);
  }
});

/**
 * List patch policies
 * GET /patches/policies
 */
app.get("/patches/policies", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 20;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const result = await patchService.listPatchPolicies(clientId, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Scan patches
 * POST /patches/scan/:assetId
 */
app.post("/patches/scan/:assetId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await patchService.scanPatches(req.params.assetId);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Deploy patches
 * POST /patches/deploy
 */
app.post("/patches/deploy", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { policyId, assetIds } = req.body;

    if (!policyId || !Array.isArray(assetIds) || assetIds.length === 0) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "policyId and assetIds array are required"
      });
    }

    const deployments = await patchService.deployPatches(policyId, assetIds);
    res.status(201).json(deployments);
  } catch (error) {
    next(error);
  }
});

/**
 * Get compliance report
 * GET /patches/compliance
 */
app.get("/patches/compliance", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string;

    if (!clientId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "clientId is required"
      });
    }

    const report = await patchService.getComplianceReport(clientId);
    res.json(report);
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

// ============ WEBSOCKET SETUP ============

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on("connection", (ws: WebSocket.WebSocket) => {
  console.log("WebSocket client connected");

  ws.on("message", (message: string) => {
    try {
      const data = JSON.parse(message);
      handleWebSocketMessage(ws, data);
    } catch (error) {
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Invalid message format"
        })
      );
    }
  });

  ws.on("close", () => {
    console.log("WebSocket client disconnected");
  });

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });
});

function handleWebSocketMessage(ws: WebSocket.WebSocket, data: any) {
  switch (data.type) {
    case "subscribe":
      if (data.assetId) {
        wsClients.set(data.assetId, ws);
        ws.send(
          JSON.stringify({
            type: "subscribed",
            assetId: data.assetId
          })
        );
      }
      break;

    case "unsubscribe":
      if (data.assetId) {
        wsClients.delete(data.assetId);
      }
      break;

    default:
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Unknown message type"
        })
      );
  }
}

function broadcastTelemetry(assetId: string, telemetry: any) {
  const client = wsClients.get(assetId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(
      JSON.stringify({
        type: "telemetry",
        assetId,
        data: telemetry
      })
    );
  }
}

// ============ SERVER ============

server.listen(port, () => {
  console.log(`RMM Service listening on port ${port}`);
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

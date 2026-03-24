import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { AppError } from "@dsuperops/shared";

import { TicketService } from "./services/ticket.service";
import { ClientService } from "./services/client.service";
import { ContractService } from "./services/contract.service";
import { SLAService } from "./services/sla.service";

dotenv.config();

const app: Express = express();
const prisma = new PrismaClient();
const port = process.env.PSA_SERVICE_PORT || 4002;

// Middleware
app.use(cors());
app.use(express.json());

// Services
const ticketService = new TicketService(prisma);
const clientService = new ClientService(prisma);
const contractService = new ContractService(prisma);
const slaService = new SLAService(prisma);

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", service: "psa", timestamp: new Date().toISOString() });
});

// ============ TICKET ROUTES ============

/**
 * Create a new ticket
 * POST /tickets
 */
app.post("/tickets", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clientId, title, description, priority, createdById } = req.body;

    if (!clientId || !title || !description || !priority || !createdById) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const ticket = await ticketService.createTicket(
      clientId,
      title,
      description,
      priority,
      createdById
    );

    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
});

/**
 * Get ticket by ID
 * GET /tickets/:id
 */
app.get("/tickets/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticket = await ticketService.getTicket(req.params.id);
    res.json(ticket);
  } catch (error) {
    next(error);
  }
});

/**
 * Update ticket
 * PATCH /tickets/:id
 */
app.patch("/tickets/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, status, priority, userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "userId is required"
      });
    }

    const ticket = await ticketService.updateTicket(
      req.params.id,
      { title, description, status, priority },
      userId
    );

    res.json(ticket);
  } catch (error) {
    next(error);
  }
});

/**
 * Assign ticket
 * POST /tickets/:id/assign
 */
app.post("/tickets/:id/assign", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, assignedById } = req.body;

    if (!userId || !assignedById) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "userId and assignedById are required"
      });
    }

    const ticket = await ticketService.assignTicket(req.params.id, userId, assignedById);
    res.json(ticket);
  } catch (error) {
    next(error);
  }
});

/**
 * Merge tickets
 * POST /tickets/:id/merge
 */
app.post("/tickets/:id/merge", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { targetTicketId, userId } = req.body;

    if (!targetTicketId || !userId) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "targetTicketId and userId are required"
      });
    }

    const ticket = await ticketService.mergeTickets(req.params.id, targetTicketId, userId);
    res.json(ticket);
  } catch (error) {
    next(error);
  }
});

/**
 * Add comment to ticket
 * POST /tickets/:id/comments
 */
app.post("/tickets/:id/comments", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, message } = req.body;

    if (!userId || !message) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "userId and message are required"
      });
    }

    const activity = await ticketService.addComment(req.params.id, userId, message);
    res.status(201).json(activity);
  } catch (error) {
    next(error);
  }
});

/**
 * Check SLA breaches
 * POST /tickets/sla/check
 */
app.post("/tickets/sla/check", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId } = req.body;
    await ticketService.checkSLABreaches(ticketId);
    res.json({ status: "ok", message: "SLA breach check completed" });
  } catch (error) {
    next(error);
  }
});

// ============ CLIENT ROUTES ============

/**
 * Create a new client
 * POST /clients
 */
app.post("/clients", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, industry, phone, email, timezone, website, billingEmail } = req.body;

    if (!name || !industry || !phone || !email || !timezone) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const client = await clientService.createClient(
      name,
      industry,
      phone,
      email,
      timezone,
      website,
      billingEmail
    );

    res.status(201).json(client);
  } catch (error) {
    next(error);
  }
});

/**
 * Get client by ID
 * GET /clients/:id
 */
app.get("/clients/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const client = await clientService.getClient(req.params.id);
    res.json(client);
  } catch (error) {
    next(error);
  }
});

/**
 * Update client
 * PATCH /clients/:id
 */
app.patch("/clients/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const client = await clientService.updateClient(req.params.id, req.body);
    res.json(client);
  } catch (error) {
    next(error);
  }
});

/**
 * List clients
 * GET /clients
 */
app.get("/clients", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 20;

    const result = await clientService.listClients(status, skip, take);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Get client statistics
 * GET /clients/:id/stats
 */
app.get("/clients/:id/stats", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await clientService.getClientStats(req.params.id);
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

/**
 * Add contact to client
 * POST /clients/:id/contacts
 */
app.post("/clients/:id/contacts", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, title, email, phone, isPrimary } = req.body;

    if (!name || !title || !email || !phone) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const contact = await clientService.addContact(
      req.params.id,
      name,
      title,
      email,
      phone,
      isPrimary
    );

    res.status(201).json(contact);
  } catch (error) {
    next(error);
  }
});

// ============ CONTRACT ROUTES ============

/**
 * Create a new contract
 * POST /contracts
 */
app.post("/contracts", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      clientId,
      name,
      type,
      startDate,
      endDate,
      value,
      billingCycle,
      supportLevel,
      description,
      terms
    } = req.body;

    if (!clientId || !name || !type || !startDate || !endDate || !value || !billingCycle || !supportLevel) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: "Missing required fields"
      });
    }

    const contract = await contractService.createContract(
      clientId,
      name,
      type,
      new Date(startDate),
      new Date(endDate),
      value,
      billingCycle,
      supportLevel,
      description,
      terms
    );

    res.status(201).json(contract);
  } catch (error) {
    next(error);
  }
});

/**
 * Get contract by ID
 * GET /contracts/:id
 */
app.get("/contracts/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const contract = await contractService.getContract(req.params.id);
    res.json(contract);
  } catch (error) {
    next(error);
  }
});

/**
 * Get contract billing summary
 * GET /contracts/:id/billing
 */
app.get("/contracts/:id/billing", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await contractService.getContractBillingSummary(req.params.id);
    res.json(summary);
  } catch (error) {
    next(error);
  }
});

/**
 * Get expiring contracts
 * GET /contracts/expiring
 */
app.get("/contracts/expiring", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const contracts = await contractService.getExpiringContracts(days);
    res.json(contracts);
  } catch (error) {
    next(error);
  }
});

// ============ SLA ROUTES ============

/**
 * Get SLA for contract
 * GET /sla/:contractId
 */
app.get("/sla/:contractId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sla = await slaService.getSLA(req.params.contractId);
    res.json(sla);
  } catch (error) {
    next(error);
  }
});

/**
 * Get ticket SLA metrics
 * GET /sla/ticket/:ticketId
 */
app.get("/sla/ticket/:ticketId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const metrics = await slaService.getTicketSLAMetrics(req.params.ticketId);
    res.json(metrics);
  } catch (error) {
    next(error);
  }
});

/**
 * Get breached tickets
 * GET /sla/breached
 */
app.get("/sla/breached", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string | undefined;
    const tickets = await slaService.getBreachedTickets(clientId);
    res.json(tickets);
  } catch (error) {
    next(error);
  }
});

/**
 * Get SLA violations report
 * GET /sla/report
 */
app.get("/sla/report", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.clientId as string | undefined;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

    const report = await slaService.getSLAViolationsReport(clientId, startDate, endDate);
    res.json(report);
  } catch (error) {
    next(error);
  }
});

// ============ ERROR HANDLING ============

/**
 * Error handling middleware
 */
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
  console.log(`PSA Service listening on port ${port}`);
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

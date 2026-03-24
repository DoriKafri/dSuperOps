import { PrismaClient } from "@prisma/client";
import {
  Runbook,
  RunbookStatus,
  RunbookExecution,
  ExecutionStatus,
  ExecutionLog,
  AppError,
  ERROR_CODES,
  RUNBOOK_DEFAULTS
} from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

export class RunbookEngine {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new runbook
   */
  async createRunbook(
    name: string,
    description: string,
    steps: any[],
    tags: string[],
    createdById: string
  ): Promise<Runbook> {
    try {
      const runbook = await this.prisma.runbook.create({
        data: {
          name,
          description,
          status: RunbookStatus.DRAFT,
          tags,
          createdBy: createdById,
          steps: {
            createMany: {
              data: steps.map((step, index) => ({
                ...step,
                order: index + 1
              }))
            }
          }
        },
        include: {
          steps: true,
          createdBy: true
        }
      });

      return runbook as unknown as Runbook;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to create runbook",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get runbook
   */
  async getRunbook(runbookId: string): Promise<Runbook> {
    try {
      const runbook = await this.prisma.runbook.findUnique({
        where: { id: runbookId },
        include: {
          steps: { orderBy: { order: "asc" } },
          createdBy: true
        }
      });

      if (!runbook) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Runbook not found"
        );
      }

      return runbook as unknown as Runbook;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch runbook",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Publish runbook
   */
  async publishRunbook(runbookId: string): Promise<Runbook> {
    try {
      const runbook = await this.getRunbook(runbookId);

      if (runbook.status !== RunbookStatus.DRAFT) {
        throw new AppError(
          ERROR_CODES.INVALID_INPUT,
          400,
          "Only draft runbooks can be published"
        );
      }

      const updated = await this.prisma.runbook.update({
        where: { id: runbookId },
        data: { status: RunbookStatus.PUBLISHED },
        include: {
          steps: { orderBy: { order: "asc" } },
          createdBy: true
        }
      });

      return updated as unknown as Runbook;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to publish runbook",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Execute runbook
   */
  async executeRunbook(runbookId: string, triggeredById: string): Promise<RunbookExecution> {
    try {
      const runbook = await this.getRunbook(runbookId);

      if (runbook.status !== RunbookStatus.PUBLISHED) {
        throw new AppError(
          ERROR_CODES.INVALID_INPUT,
          400,
          "Only published runbooks can be executed"
        );
      }

      // Create execution record
      const execution = await this.prisma.runbookExecution.create({
        data: {
          runbookId,
          triggeredBy: triggeredById,
          status: ExecutionStatus.RUNNING,
          currentStep: 0,
          startedAt: new Date(),
          logs: []
        }
      });

      // Execute steps
      this.executeSteps(execution.id, runbook).catch(console.error);

      return execution as unknown as RunbookExecution;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to execute runbook",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Execute runbook steps
   */
  private async executeSteps(executionId: string, runbook: Runbook): Promise<void> {
    try {
      const execution = await this.prisma.runbookExecution.findUnique({
        where: { id: executionId }
      });

      if (!execution) return;

      const logs: ExecutionLog[] = [];
      let currentStep = 0;

      for (const step of runbook.steps || []) {
        currentStep = step.order || 0;

        // Update current step
        await this.prisma.runbookExecution.update({
          where: { id: executionId },
          data: { currentStep }
        });

        // Add log entry
        const logEntry: ExecutionLog = {
          timestamp: new Date(),
          step: currentStep,
          message: `Executing step: ${step.title}`,
          level: "INFO"
        };
        logs.push(logEntry);

        try {
          // Execute step based on type
          await this.executeStep(step, logs);

          // Check timeout
          if (step.timeout) {
            const timeout = new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Step timeout")), step.timeout * 1000)
            );

            await Promise.race([timeout]);
          }

          logEntry.message = `✓ Completed: ${step.title}`;
        } catch (error) {
          logEntry.message = `✗ Failed: ${step.title} - ${String(error)}`;
          logEntry.level = "ERROR";

          logs.push(logEntry);

          // Stop execution on error
          await this.prisma.runbookExecution.update({
            where: { id: executionId },
            data: {
              status: ExecutionStatus.FAILED,
              completedAt: new Date(),
              logs
            }
          });

          return;
        }
      }

      // Mark as completed
      await this.prisma.runbookExecution.update({
        where: { id: executionId },
        data: {
          status: ExecutionStatus.COMPLETED,
          completedAt: new Date(),
          logs
        }
      });

      console.log(`Runbook execution ${executionId} completed successfully`);
    } catch (error) {
      console.error("Error executing runbook steps:", error);

      // Mark as failed
      await this.prisma.runbookExecution.update({
        where: { id: executionId },
        data: {
          status: ExecutionStatus.FAILED,
          completedAt: new Date()
        }
      });
    }
  }

  /**
   * Execute individual step
   */
  private async executeStep(step: any, logs: ExecutionLog[]): Promise<void> {
    switch (step.type) {
      case "ACTION":
        await this.executeAction(step, logs);
        break;
      case "APPROVAL":
        await this.requestApproval(step, logs);
        break;
      case "CONDITION":
        await this.evaluateCondition(step, logs);
        break;
      case "NOTIFICATION":
        await this.sendNotification(step, logs);
        break;
      case "SCRIPT":
        await this.executeScript(step, logs);
        break;
      case "MANUAL":
        await this.executeManual(step, logs);
        break;
      default:
        throw new Error(`Unknown step type: ${step.type}`);
    }
  }

  /**
   * Execute action step
   */
  private async executeAction(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Executing action: ${step.action}`);
    // Placeholder for actual action execution
    // Would dispatch commands, call APIs, etc.
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Action executed: ${step.action}`,
      level: "INFO"
    });
  }

  /**
   * Request approval
   */
  private async requestApproval(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Requesting approval: ${step.title}`);
    // TODO: Implement approval workflow
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Approval requested: ${step.title}`,
      level: "INFO"
    });
  }

  /**
   * Evaluate condition
   */
  private async evaluateCondition(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Evaluating condition: ${step.condition}`);
    // TODO: Implement condition evaluation
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Condition evaluated: ${step.condition}`,
      level: "INFO"
    });
  }

  /**
   * Send notification
   */
  private async sendNotification(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Sending notification: ${step.title}`);
    // Would call notification service
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Notification sent: ${step.title}`,
      level: "INFO"
    });
  }

  /**
   * Execute script
   */
  private async executeScript(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Executing script: ${step.action}`);
    // TODO: Implement script execution (could be shell, Python, etc.)
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Script executed: ${step.action}`,
      level: "INFO"
    });
  }

  /**
   * Execute manual step
   */
  private async executeManual(step: any, logs: ExecutionLog[]): Promise<void> {
    console.log(`Manual step: ${step.title}`);
    logs.push({
      timestamp: new Date(),
      step: step.order,
      message: `Manual step: ${step.title}`,
      level: "INFO"
    });
  }

  /**
   * Get execution
   */
  async getExecution(executionId: string): Promise<RunbookExecution> {
    try {
      const execution = await this.prisma.runbookExecution.findUnique({
        where: { id: executionId },
        include: {
          runbook: true,
          triggeredBy: true
        }
      });

      if (!execution) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Execution not found"
        );
      }

      return execution as unknown as RunbookExecution;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch execution",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List runbooks
   */
  async listRunbooks(
    status?: RunbookStatus,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: Runbook[]; total: number }> {
    try {
      const where = status ? { status } : {};

      const [data, total] = await Promise.all([
        this.prisma.runbook.findMany({
          where,
          include: {
            steps: true,
            createdBy: true
          },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.runbook.count({ where })
      ]);

      return {
        data: data as unknown as Runbook[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list runbooks",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get execution history
   */
  async getExecutionHistory(
    runbookId: string,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: RunbookExecution[]; total: number }> {
    try {
      const [data, total] = await Promise.all([
        this.prisma.runbookExecution.findMany({
          where: { runbookId },
          include: {
            runbook: true,
            triggeredBy: true
          },
          skip,
          take,
          orderBy: { startedAt: "desc" }
        }),
        this.prisma.runbookExecution.count({ where: { runbookId } })
      ]);

      return {
        data: data as unknown as RunbookExecution[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get execution history",
        { originalError: String(error) }
      );
    }
  }
}

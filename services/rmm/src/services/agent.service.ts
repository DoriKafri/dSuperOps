import { PrismaClient } from "@prisma/client";
import { Agent, AgentStatus, AppError, ERROR_CODES } from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

export class AgentService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Register a new agent
   */
  async registerAgent(
    assetId: string,
    clientId: string,
    version: string
  ): Promise<Agent> {
    try {
      // Verify asset exists
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId }
      });

      if (!asset) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Asset not found"
        );
      }

      // Check if agent already exists
      let agent = await this.prisma.agent.findUnique({
        where: { assetId }
      });

      if (agent) {
        // Update existing agent
        agent = await this.prisma.agent.update({
          where: { assetId },
          data: {
            version,
            status: AgentStatus.ONLINE,
            lastHeartbeat: new Date()
          }
        });
      } else {
        // Create new agent
        agent = await this.prisma.agent.create({
          data: {
            assetId,
            clientId,
            version,
            status: AgentStatus.ONLINE,
            lastHeartbeat: new Date(),
            registeredAt: new Date()
          }
        });
      }

      return agent as unknown as Agent;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to register agent",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Process agent heartbeat
   */
  async processHeartbeat(assetId: string): Promise<Agent> {
    try {
      const agent = await this.prisma.agent.findUnique({
        where: { assetId }
      });

      if (!agent) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Agent not found"
        );
      }

      const updated = await this.prisma.agent.update({
        where: { assetId },
        data: {
          status: AgentStatus.ONLINE,
          lastHeartbeat: new Date()
        }
      });

      // Also update asset status
      await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          lastSeen: new Date(),
          status: "ONLINE"
        }
      });

      return updated as unknown as Agent;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to process heartbeat",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get agent by asset ID
   */
  async getAgent(assetId: string): Promise<Agent> {
    try {
      const agent = await this.prisma.agent.findUnique({
        where: { assetId }
      });

      if (!agent) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Agent not found"
        );
      }

      return agent as unknown as Agent;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch agent",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update agent status
   */
  async updateAgentStatus(assetId: string, status: AgentStatus): Promise<Agent> {
    try {
      const agent = await this.prisma.agent.findUnique({
        where: { assetId }
      });

      if (!agent) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Agent not found"
        );
      }

      const updated = await this.prisma.agent.update({
        where: { assetId },
        data: { status }
      });

      return updated as unknown as Agent;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update agent status",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List agents for a client
   */
  async listAgents(
    clientId: string,
    status?: AgentStatus,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: Agent[]; total: number }> {
    try {
      const where = {
        clientId,
        ...(status && { status })
      };

      const [data, total] = await Promise.all([
        this.prisma.agent.findMany({
          where,
          skip,
          take,
          orderBy: { lastHeartbeat: "desc" }
        }),
        this.prisma.agent.count({ where })
      ]);

      return {
        data: data as unknown as Agent[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list agents",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Check for stale agents and mark as offline
   */
  async checkStaleAgents(thresholdMinutes: number = 15): Promise<Agent[]> {
    try {
      const threshold = new Date();
      threshold.setMinutes(threshold.getMinutes() - thresholdMinutes);

      const staleAgents = await this.prisma.agent.findMany({
        where: {
          lastHeartbeat: { lt: threshold },
          status: { not: AgentStatus.OFFLINE }
        }
      });

      // Update stale agents to offline
      for (const agent of staleAgents) {
        await this.prisma.agent.update({
          where: { id: agent.id },
          data: { status: AgentStatus.OFFLINE }
        });
      }

      return staleAgents as unknown as Agent[];
    } catch (error) {
      console.error("Error checking stale agents:", error);
      return [];
    }
  }

  /**
   * Dispatch command to agent
   */
  async dispatchCommand(
    assetId: string,
    commandType: string,
    commandData: Record<string, any>
  ): Promise<{ commandId: string; status: string }> {
    try {
      const agent = await this.prisma.agent.findUnique({
        where: { assetId }
      });

      if (!agent) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Agent not found"
        );
      }

      if (agent.status === AgentStatus.OFFLINE) {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          409,
          "Agent is offline"
        );
      }

      const commandId = uuidv4();

      // Store command (would be in a separate command queue table)
      console.log(`Dispatching command ${commandId} to asset ${assetId}:`, {
        type: commandType,
        data: commandData
      });

      return {
        commandId,
        status: "dispatched"
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to dispatch command",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get agent statistics
   */
  async getAgentStats(clientId: string): Promise<any> {
    try {
      const [totalAgents, onlineAgents, offlineAgents] = await Promise.all([
        this.prisma.agent.count({ where: { clientId } }),
        this.prisma.agent.count({
          where: { clientId, status: AgentStatus.ONLINE }
        }),
        this.prisma.agent.count({
          where: { clientId, status: AgentStatus.OFFLINE }
        })
      ]);

      return {
        clientId,
        totalAgents,
        onlineAgents,
        offlineAgents,
        onlinePercentage:
          totalAgents > 0 ? ((onlineAgents / totalAgents) * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get agent statistics",
        { originalError: String(error) }
      );
    }
  }
}

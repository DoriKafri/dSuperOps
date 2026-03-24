import { PrismaClient } from "@prisma/client";
import { PatchPolicy, PatchDeployment, DeploymentStatus, AppError, ERROR_CODES } from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

export class PatchService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create patch policy
   */
  async createPatchPolicy(
    clientId: string,
    name: string,
    operatingSystem: string,
    autoApprove: boolean = false,
    description?: string,
    deploymentSchedule?: string
  ): Promise<PatchPolicy> {
    try {
      // Verify client exists
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Client not found"
        );
      }

      const policy = await this.prisma.patchPolicy.create({
        data: {
          clientId,
          name,
          description,
          operatingSystem,
          autoApprove,
          deploymentSchedule
        }
      });

      return policy as unknown as PatchPolicy;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to create patch policy",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get patch policy
   */
  async getPatchPolicy(policyId: string): Promise<PatchPolicy> {
    try {
      const policy = await this.prisma.patchPolicy.findUnique({
        where: { id: policyId }
      });

      if (!policy) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Patch policy not found"
        );
      }

      return policy as unknown as PatchPolicy;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch patch policy",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List patch policies for a client
   */
  async listPatchPolicies(
    clientId: string,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: PatchPolicy[]; total: number }> {
    try {
      const [data, total] = await Promise.all([
        this.prisma.patchPolicy.findMany({
          where: { clientId },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.patchPolicy.count({ where: { clientId } })
      ]);

      return {
        data: data as unknown as PatchPolicy[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list patch policies",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Scan asset for available patches
   */
  async scanPatches(assetId: string): Promise<{ patchCount: number; patches: any[] }> {
    try {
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

      // Simulate patch scanning (in reality, would communicate with agent)
      const mockPatches = [
        {
          id: uuidv4(),
          name: "Windows Security Update KB5012345",
          severity: "CRITICAL",
          released: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        },
        {
          id: uuidv4(),
          name: "Windows Update KB5012346",
          severity: "IMPORTANT",
          released: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
        },
        {
          id: uuidv4(),
          name: "Driver Update - Network",
          severity: "MODERATE",
          released: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      ];

      console.log(`Scanned asset ${assetId} for patches:`, mockPatches);

      return {
        patchCount: mockPatches.length,
        patches: mockPatches
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to scan patches",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Create patch deployment
   */
  async deployPatches(
    policyId: string,
    assetIds: string[]
  ): Promise<PatchDeployment[]> {
    try {
      const policy = await this.getPatchPolicy(policyId);

      const deployments = [];

      for (const assetId of assetIds) {
        // Verify asset exists
        const asset = await this.prisma.asset.findUnique({
          where: { id: assetId }
        });

        if (!asset) {
          console.warn(`Asset ${assetId} not found, skipping`);
          continue;
        }

        const deployment = await this.prisma.patchDeployment.create({
          data: {
            policyId,
            assetId,
            status: policy.autoApprove ? DeploymentStatus.IN_PROGRESS : DeploymentStatus.PENDING,
            patchCount: 3 // Mock count
          }
        });

        deployments.push(deployment as unknown as PatchDeployment);

        // If auto-approved, simulate deployment
        if (policy.autoApprove) {
          await this.completeDeployment(deployment.id);
        }
      }

      return deployments;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to deploy patches",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Approve patch deployment
   */
  async approveDeployment(deploymentId: string): Promise<PatchDeployment> {
    try {
      const deployment = await this.prisma.patchDeployment.findUnique({
        where: { id: deploymentId }
      });

      if (!deployment) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Deployment not found"
        );
      }

      if (deployment.status !== DeploymentStatus.PENDING) {
        throw new AppError(
          ERROR_CODES.INVALID_INPUT,
          400,
          "Only pending deployments can be approved"
        );
      }

      const updated = await this.prisma.patchDeployment.update({
        where: { id: deploymentId },
        data: { status: DeploymentStatus.IN_PROGRESS }
      });

      // Simulate deployment completion
      setTimeout(() => {
        this.completeDeployment(deploymentId).catch(console.error);
      }, 2000);

      return updated as unknown as PatchDeployment;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to approve deployment",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Complete patch deployment
   */
  async completeDeployment(deploymentId: string): Promise<PatchDeployment> {
    try {
      const deployment = await this.prisma.patchDeployment.findUnique({
        where: { id: deploymentId }
      });

      if (!deployment) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Deployment not found"
        );
      }

      const updated = await this.prisma.patchDeployment.update({
        where: { id: deploymentId },
        data: {
          status: DeploymentStatus.COMPLETED,
          completedAt: new Date()
        }
      });

      return updated as unknown as PatchDeployment;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to complete deployment",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Rollback patch deployment
   */
  async rollbackDeployment(deploymentId: string, reason?: string): Promise<PatchDeployment> {
    try {
      const deployment = await this.prisma.patchDeployment.findUnique({
        where: { id: deploymentId }
      });

      if (!deployment) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Deployment not found"
        );
      }

      const updated = await this.prisma.patchDeployment.update({
        where: { id: deploymentId },
        data: {
          status: DeploymentStatus.ROLLBACK,
          failureReason: reason || "Manual rollback"
        }
      });

      console.log(`Rolled back deployment ${deploymentId}:`, reason);

      return updated as unknown as PatchDeployment;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to rollback deployment",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get deployment history for an asset
   */
  async getDeploymentHistory(
    assetId: string,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: PatchDeployment[]; total: number }> {
    try {
      const [data, total] = await Promise.all([
        this.prisma.patchDeployment.findMany({
          where: { assetId },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.patchDeployment.count({ where: { assetId } })
      ]);

      return {
        data: data as unknown as PatchDeployment[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get deployment history",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get patch compliance report
   */
  async getComplianceReport(clientId: string): Promise<any> {
    try {
      const assets = await this.prisma.asset.findMany({
        where: { clientId }
      });

      const compliantAssets = assets.length; // Mock: assume all compliant
      const nonCompliantAssets = 0;

      return {
        clientId,
        totalAssets: assets.length,
        compliant: compliantAssets,
        nonCompliant: nonCompliantAssets,
        compliancePercentage:
          assets.length > 0 ? ((compliantAssets / assets.length) * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get compliance report",
        { originalError: String(error) }
      );
    }
  }
}

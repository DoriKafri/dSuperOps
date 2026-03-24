import { PrismaClient } from "@prisma/client";
import { Contract, ContractStatus, ContractType, SLA, AppError, ERROR_CODES } from "@dsuperops/shared";
import { DEFAULT_SLA_TIMES } from "@dsuperops/shared";

export class ContractService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new contract
   */
  async createContract(
    clientId: string,
    name: string,
    type: ContractType,
    startDate: Date,
    endDate: Date,
    value: number,
    billingCycle: string,
    supportLevel: string,
    description?: string,
    terms?: string
  ): Promise<Contract> {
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

      // Validate dates
      if (startDate >= endDate) {
        throw new AppError(
          ERROR_CODES.INVALID_INPUT,
          400,
          "Start date must be before end date"
        );
      }

      const contract = await this.prisma.contract.create({
        data: {
          clientId,
          name,
          description,
          type,
          startDate,
          endDate,
          value,
          billingCycle,
          supportLevel,
          terms,
          status: ContractStatus.ACTIVE
        },
        include: {
          client: true,
          sla: true
        }
      });

      // Create default SLA
      await this.createDefaultSLA(contract.id, supportLevel);

      return contract as unknown as Contract;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to create contract",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get contract by ID
   */
  async getContract(contractId: string): Promise<Contract> {
    try {
      const contract = await this.prisma.contract.findUnique({
        where: { id: contractId },
        include: {
          client: true,
          sla: true
        }
      });

      if (!contract) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Contract not found"
        );
      }

      return contract as unknown as Contract;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch contract",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update contract
   */
  async updateContract(
    contractId: string,
    updates: Partial<Contract>
  ): Promise<Contract> {
    try {
      const contract = await this.prisma.contract.findUnique({
        where: { id: contractId }
      });

      if (!contract) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Contract not found"
        );
      }

      const updated = await this.prisma.contract.update({
        where: { id: contractId },
        data: {
          ...(updates.name && { name: updates.name }),
          ...(updates.description && { description: updates.description }),
          ...(updates.status && { status: updates.status }),
          ...(updates.value && { value: updates.value }),
          ...(updates.endDate && { endDate: updates.endDate })
        },
        include: {
          client: true,
          sla: true
        }
      });

      return updated as unknown as Contract;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update contract",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List contracts for a client
   */
  async listContracts(
    clientId: string,
    status?: ContractStatus,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: Contract[]; total: number }> {
    try {
      const where = {
        clientId,
        ...(status && { status })
      };

      const [data, total] = await Promise.all([
        this.prisma.contract.findMany({
          where,
          include: {
            client: true,
            sla: true
          },
          skip,
          take,
          orderBy: { startDate: "desc" }
        }),
        this.prisma.contract.count({ where })
      ]);

      return {
        data: data as unknown as Contract[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list contracts",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Create default SLA based on support level
   */
  private async createDefaultSLA(contractId: string, supportLevel: string): Promise<SLA> {
    try {
      const slaTimes = this.getSLATimesBySupportLevel(supportLevel);

      const sla = await this.prisma.sla.create({
        data: {
          contractId,
          responseTimeMinutes: slaTimes.responseTime,
          resolutionTimeMinutes: slaTimes.resolutionTime,
          businessHoursOnly: slaTimes.businessHoursOnly,
          escalationPolicy: {
            level1: {
              afterMinutes: Math.floor(slaTimes.responseTime / 2),
              notifyUsers: []
            },
            level2: {
              afterMinutes: slaTimes.responseTime,
              notifyUsers: []
            }
          }
        }
      });

      return sla as unknown as SLA;
    } catch (error) {
      console.error("Error creating default SLA:", error);
      throw error;
    }
  }

  /**
   * Get SLA times based on support level
   */
  private getSLATimesBySupportLevel(
    supportLevel: string
  ): {
    responseTime: number;
    resolutionTime: number;
    businessHoursOnly: boolean;
  } {
    const slaConfigs: Record<string, any> = {
      BASIC: {
        responseTime: 1440, // 24 hours
        resolutionTime: 4320, // 72 hours
        businessHoursOnly: true
      },
      STANDARD: {
        responseTime: 480, // 8 hours
        resolutionTime: 1440, // 24 hours
        businessHoursOnly: true
      },
      PREMIUM: {
        responseTime: 240, // 4 hours
        resolutionTime: 480, // 8 hours
        businessHoursOnly: false
      },
      ENTERPRISE: {
        responseTime: 60, // 1 hour
        resolutionTime: 240, // 4 hours
        businessHoursOnly: false
      }
    };

    return slaConfigs[supportLevel] || slaConfigs.STANDARD;
  }

  /**
   * Check for expiring contracts
   */
  async getExpiringContracts(daysUntilExpiry: number = 30): Promise<Contract[]> {
    try {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + daysUntilExpiry);

      const contracts = await this.prisma.contract.findMany({
        where: {
          status: ContractStatus.ACTIVE,
          endDate: {
            lte: expiryDate,
            gte: new Date()
          }
        },
        include: {
          client: true,
          sla: true
        },
        orderBy: { endDate: "asc" }
      });

      return contracts as unknown as Contract[];
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get expiring contracts",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Calculate contract renewal value
   */
  async calculateRenewalValue(
    contractId: string,
    inflationPercentage: number = 0
  ): Promise<number> {
    try {
      const contract = await this.getContract(contractId);
      return contract.value * (1 + inflationPercentage / 100);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to calculate renewal value",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get contract with billing summary
   */
  async getContractBillingSummary(contractId: string): Promise<any> {
    try {
      const contract = await this.getContract(contractId);

      const monthsPassed = this.calculateMonthsPassed(contract.startDate, new Date());
      const monthsTotal = this.calculateMonthsPassed(contract.startDate, contract.endDate);

      let billingAmount = 0;
      switch (contract.billingCycle) {
        case "MONTHLY":
          billingAmount = contract.value;
          break;
        case "QUARTERLY":
          billingAmount = contract.value / 4;
          break;
        case "ANNUAL":
          billingAmount = contract.value / 12;
          break;
      }

      return {
        contractId,
        totalValue: contract.value,
        billedSoFar: billingAmount * monthsPassed,
        monthsPassed,
        monthsTotal,
        remainingValue: contract.value - (billingAmount * monthsPassed),
        monthlyEquivalent: contract.value / monthsTotal,
        status: contract.status
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get billing summary",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Calculate months between two dates
   */
  private calculateMonthsPassed(startDate: Date, endDate: Date): number {
    const months =
      (endDate.getFullYear() - startDate.getFullYear()) * 12 +
      (endDate.getMonth() - startDate.getMonth());
    return Math.max(0, months);
  }
}

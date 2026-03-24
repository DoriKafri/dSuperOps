import { PrismaClient } from "@prisma/client";
import { Asset, AssetStatus, AssetType, Telemetry, AppError, ERROR_CODES, ALERT_THRESHOLDS, ASSET_OFFLINE_THRESHOLD_MINUTES } from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

export class AssetService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Register a new asset
   */
  async registerAsset(
    clientId: string,
    name: string,
    type: AssetType,
    serial?: string,
    model?: string,
    macAddress?: string,
    os?: string
  ): Promise<Asset> {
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

      const asset = await this.prisma.asset.create({
        data: {
          clientId,
          name,
          type,
          serial,
          model,
          macAddress,
          os,
          status: AssetStatus.OFFLINE,
          lastSeen: new Date()
        },
        include: {
          client: true,
          telemetry: true,
          alerts: true
        }
      });

      return asset as unknown as Asset;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to register asset",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get asset by ID
   */
  async getAsset(assetId: string): Promise<Asset> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
        include: {
          client: true,
          telemetry: true,
          alerts: true
        }
      });

      if (!asset) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Asset not found"
        );
      }

      return asset as unknown as Asset;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch asset",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update asset information
   */
  async updateAsset(
    assetId: string,
    updates: Partial<Asset>
  ): Promise<Asset> {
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

      const updated = await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          ...(updates.name && { name: updates.name }),
          ...(updates.status && { status: updates.status }),
          ...(updates.ipAddress && { ipAddress: updates.ipAddress }),
          ...(updates.osVersion && { osVersion: updates.osVersion }),
          ...(updates.cpu && { cpu: updates.cpu }),
          ...(updates.memory && { memory: updates.memory }),
          ...(updates.disk && { disk: updates.disk }),
          ...(updates.customFields && { customFields: updates.customFields })
        },
        include: {
          client: true,
          telemetry: true,
          alerts: true
        }
      });

      return updated as unknown as Asset;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update asset",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Report telemetry data
   */
  async reportTelemetry(
    assetId: string,
    cpuUsage: number,
    memoryUsage: number,
    diskUsage: number,
    temperature?: number,
    diskReadMBps?: number,
    diskWriteMBps?: number,
    networkInMbps?: number,
    networkOutMbps?: number,
    processCount?: number
  ): Promise<Telemetry> {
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

      // Update asset status and last seen
      const status = this.determineAssetStatus(cpuUsage, memoryUsage, diskUsage);
      await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          status,
          lastSeen: new Date(),
          agentVersion: "1.0.0" // TODO: get from agent
        }
      });

      // Record telemetry
      const telemetry = await this.prisma.telemetry.create({
        data: {
          assetId,
          cpuUsage,
          memoryUsage,
          diskUsage,
          temperature,
          diskReadMBps,
          diskWriteMBps,
          networkInMbps,
          networkOutMbps,
          processCount,
          timestamp: new Date()
        }
      });

      // Check for alert conditions
      await this.checkAlertConditions(assetId, cpuUsage, memoryUsage, diskUsage, temperature);

      return telemetry as unknown as Telemetry;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to report telemetry",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get telemetry history for an asset
   */
  async getTelemetryHistory(
    assetId: string,
    hours: number = 24,
    limit: number = 100
  ): Promise<Telemetry[]> {
    try {
      const since = new Date();
      since.setHours(since.getHours() - hours);

      const telemetry = await this.prisma.telemetry.findMany({
        where: {
          assetId,
          timestamp: { gte: since }
        },
        orderBy: { timestamp: "desc" },
        take: limit
      });

      return telemetry as unknown as Telemetry[];
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch telemetry history",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List assets for a client
   */
  async listAssets(
    clientId: string,
    type?: AssetType,
    status?: AssetStatus,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: Asset[]; total: number }> {
    try {
      const where = {
        clientId,
        ...(type && { type }),
        ...(status && { status })
      };

      const [data, total] = await Promise.all([
        this.prisma.asset.findMany({
          where,
          include: {
            client: true,
            telemetry: true,
            alerts: true
          },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.asset.count({ where })
      ]);

      return {
        data: data as unknown as Asset[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list assets",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Check for offline assets
   */
  async checkOfflineAssets(): Promise<Asset[]> {
    try {
      const threshold = new Date();
      threshold.setMinutes(threshold.getMinutes() - ASSET_OFFLINE_THRESHOLD_MINUTES);

      const offlineAssets = await this.prisma.asset.findMany({
        where: {
          lastSeen: { lt: threshold },
          status: { not: AssetStatus.OFFLINE }
        },
        include: {
          client: true,
          telemetry: true,
          alerts: true
        }
      });

      // Update status to offline
      for (const asset of offlineAssets) {
        await this.prisma.asset.update({
          where: { id: asset.id },
          data: { status: AssetStatus.OFFLINE }
        });
      }

      return offlineAssets as unknown as Asset[];
    } catch (error) {
      console.error("Error checking offline assets:", error);
      return [];
    }
  }

  /**
   * Determine asset status based on telemetry
   */
  private determineAssetStatus(cpuUsage: number, memoryUsage: number, diskUsage: number): AssetStatus {
    // If any metric is critical, mark as maintenance (or offline if severe)
    if (
      cpuUsage > ALERT_THRESHOLDS.CPU_USAGE_CRITICAL ||
      memoryUsage > ALERT_THRESHOLDS.MEMORY_USAGE_CRITICAL ||
      diskUsage > ALERT_THRESHOLDS.DISK_USAGE_CRITICAL
    ) {
      return AssetStatus.MAINTENANCE;
    }

    return AssetStatus.ONLINE;
  }

  /**
   * Check alert conditions and create alerts
   */
  private async checkAlertConditions(
    assetId: string,
    cpuUsage: number,
    memoryUsage: number,
    diskUsage: number,
    temperature?: number
  ): Promise<void> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId }
      });

      if (!asset) return;

      const alerts = [];

      // CPU alerts
      if (cpuUsage > ALERT_THRESHOLDS.CPU_USAGE_CRITICAL) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "Critical CPU Usage",
          description: `CPU usage is ${cpuUsage}%`,
          severity: "CRITICAL",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.CPU_USAGE_CRITICAL,
          currentValue: cpuUsage,
          autoCreatedTicket: false,
          metadata: { type: "cpu" }
        });
      } else if (cpuUsage > ALERT_THRESHOLDS.CPU_USAGE_WARNING) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "High CPU Usage",
          description: `CPU usage is ${cpuUsage}%`,
          severity: "WARNING",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.CPU_USAGE_WARNING,
          currentValue: cpuUsage,
          autoCreatedTicket: false,
          metadata: { type: "cpu" }
        });
      }

      // Memory alerts
      if (memoryUsage > ALERT_THRESHOLDS.MEMORY_USAGE_CRITICAL) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "Critical Memory Usage",
          description: `Memory usage is ${memoryUsage}%`,
          severity: "CRITICAL",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.MEMORY_USAGE_CRITICAL,
          currentValue: memoryUsage,
          autoCreatedTicket: false,
          metadata: { type: "memory" }
        });
      } else if (memoryUsage > ALERT_THRESHOLDS.MEMORY_USAGE_WARNING) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "High Memory Usage",
          description: `Memory usage is ${memoryUsage}%`,
          severity: "WARNING",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.MEMORY_USAGE_WARNING,
          currentValue: memoryUsage,
          autoCreatedTicket: false,
          metadata: { type: "memory" }
        });
      }

      // Disk alerts
      if (diskUsage > ALERT_THRESHOLDS.DISK_USAGE_CRITICAL) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "Critical Disk Usage",
          description: `Disk usage is ${diskUsage}%`,
          severity: "CRITICAL",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.DISK_USAGE_CRITICAL,
          currentValue: diskUsage,
          autoCreatedTicket: false,
          metadata: { type: "disk" }
        });
      } else if (diskUsage > ALERT_THRESHOLDS.DISK_USAGE_WARNING) {
        alerts.push({
          assetId,
          clientId: asset.clientId,
          title: "High Disk Usage",
          description: `Disk usage is ${diskUsage}%`,
          severity: "WARNING",
          status: "ACTIVE",
          threshold: ALERT_THRESHOLDS.DISK_USAGE_WARNING,
          currentValue: diskUsage,
          autoCreatedTicket: false,
          metadata: { type: "disk" }
        });
      }

      // Temperature alerts
      if (temperature) {
        if (temperature > ALERT_THRESHOLDS.TEMPERATURE_CRITICAL) {
          alerts.push({
            assetId,
            clientId: asset.clientId,
            title: "Critical Temperature",
            description: `Temperature is ${temperature}°C`,
            severity: "CRITICAL",
            status: "ACTIVE",
            threshold: ALERT_THRESHOLDS.TEMPERATURE_CRITICAL,
            currentValue: temperature,
            autoCreatedTicket: false,
            metadata: { type: "temperature" }
          });
        } else if (temperature > ALERT_THRESHOLDS.TEMPERATURE_WARNING) {
          alerts.push({
            assetId,
            clientId: asset.clientId,
            title: "High Temperature",
            description: `Temperature is ${temperature}°C`,
            severity: "WARNING",
            status: "ACTIVE",
            threshold: ALERT_THRESHOLDS.TEMPERATURE_WARNING,
            currentValue: temperature,
            autoCreatedTicket: false,
            metadata: { type: "temperature" }
          });
        }
      }

      // Create alerts
      for (const alertData of alerts) {
        // Check if similar alert exists
        const existingAlert = await this.prisma.alert.findFirst({
          where: {
            assetId,
            title: alertData.title,
            status: "ACTIVE"
          }
        });

        if (!existingAlert) {
          await this.prisma.alert.create({
            data: alertData
          });
        }
      }
    } catch (error) {
      console.error("Error checking alert conditions:", error);
    }
  }
}

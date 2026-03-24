import { PrismaClient } from "@prisma/client";
import { Client, ClientStatus, AppError, ERROR_CODES, CLIENT_STATUS_LABELS } from "@dsuperops/shared";

export class ClientService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new client
   */
  async createClient(
    name: string,
    industry: string,
    phone: string,
    email: string,
    timezone: string,
    website?: string,
    billingEmail?: string
  ): Promise<Client> {
    try {
      // Check for duplicate email
      const existing = await this.prisma.client.findFirst({
        where: { email }
      });

      if (existing) {
        throw new AppError(
          ERROR_CODES.DUPLICATE_ENTRY,
          409,
          "Client with this email already exists"
        );
      }

      const client = await this.prisma.client.create({
        data: {
          name,
          industry,
          phone,
          email,
          timezone,
          website,
          billingEmail,
          status: ClientStatus.ACTIVE
        },
        include: {
          contacts: true,
          contracts: true,
          assets: true,
          tickets: true
        }
      });

      return client as unknown as Client;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to create client",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get client by ID
   */
  async getClient(clientId: string): Promise<Client> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        include: {
          contacts: true,
          contracts: true,
          assets: true,
          tickets: true
        }
      });

      if (!client) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          404,
          "Client not found"
        );
      }

      return client as unknown as Client;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to fetch client",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Update client information
   */
  async updateClient(
    clientId: string,
    updates: Partial<Client>
  ): Promise<Client> {
    try {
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

      // If email is being updated, check for duplicates
      if (updates.email && updates.email !== client.email) {
        const existing = await this.prisma.client.findFirst({
          where: {
            email: updates.email,
            id: { not: clientId }
          }
        });

        if (existing) {
          throw new AppError(
            ERROR_CODES.DUPLICATE_ENTRY,
            409,
            "Email already in use by another client"
          );
        }
      }

      const updated = await this.prisma.client.update({
        where: { id: clientId },
        data: {
          ...(updates.name && { name: updates.name }),
          ...(updates.industry && { industry: updates.industry }),
          ...(updates.phone && { phone: updates.phone }),
          ...(updates.email && { email: updates.email }),
          ...(updates.timezone && { timezone: updates.timezone }),
          ...(updates.website && { website: updates.website }),
          ...(updates.billingEmail && { billingEmail: updates.billingEmail }),
          ...(updates.status && { status: updates.status })
        },
        include: {
          contacts: true,
          contracts: true,
          assets: true,
          tickets: true
        }
      });

      return updated as unknown as Client;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to update client",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Delete a client
   */
  async deleteClient(clientId: string): Promise<boolean> {
    try {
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

      // Check for active tickets
      const activeTickets = await this.prisma.ticket.count({
        where: {
          clientId,
          status: { not: "CLOSED" }
        }
      });

      if (activeTickets > 0) {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          409,
          "Cannot delete client with active tickets"
        );
      }

      // Soft delete by setting status to inactive
      await this.prisma.client.update({
        where: { id: clientId },
        data: { status: ClientStatus.INACTIVE }
      });

      return true;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to delete client",
        { originalError: String(error) }
      );
    }
  }

  /**
   * List all clients with pagination
   */
  async listClients(
    status?: ClientStatus,
    skip: number = 0,
    take: number = 20
  ): Promise<{ data: Client[]; total: number }> {
    try {
      const where = status ? { status } : {};

      const [data, total] = await Promise.all([
        this.prisma.client.findMany({
          where,
          include: {
            contacts: true,
            contracts: true,
            assets: true,
            tickets: true
          },
          skip,
          take,
          orderBy: { createdAt: "desc" }
        }),
        this.prisma.client.count({ where })
      ]);

      return {
        data: data as unknown as Client[],
        total
      };
    } catch (error) {
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to list clients",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Add contact to client
   */
  async addContact(
    clientId: string,
    name: string,
    title: string,
    email: string,
    phone: string,
    isPrimary: boolean = false
  ): Promise<any> {
    try {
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

      // If marking as primary, unmark others
      if (isPrimary) {
        await this.prisma.clientContact.updateMany({
          where: { clientId },
          data: { isPrimary: false }
        });
      }

      const contact = await this.prisma.clientContact.create({
        data: {
          clientId,
          name,
          title,
          email,
          phone,
          isPrimary
        }
      });

      return contact;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to add contact",
        { originalError: String(error) }
      );
    }
  }

  /**
   * Get client statistics
   */
  async getClientStats(clientId: string): Promise<any> {
    try {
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

      const [totalTickets, openTickets, totalAssets, activeAlerts, totalContracts] = await Promise.all([
        this.prisma.ticket.count({ where: { clientId } }),
        this.prisma.ticket.count({
          where: { clientId, status: { not: "CLOSED" } }
        }),
        this.prisma.asset.count({ where: { clientId } }),
        this.prisma.alert.count({
          where: { clientId, status: "ACTIVE" }
        }),
        this.prisma.contract.count({ where: { clientId } })
      ]);

      return {
        clientId,
        totalTickets,
        openTickets,
        totalAssets,
        activeAlerts,
        totalContracts,
        status: client.status,
        industry: client.industry
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        ERROR_CODES.DATABASE_ERROR,
        500,
        "Failed to get client statistics",
        { originalError: String(error) }
      );
    }
  }
}

import { GraphQLContext } from '../../context';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface ClientFilter {
  name?: string;
  industry?: string;
  status?: string;
}

interface CreateClientInput {
  name: string;
  industry?: string;
  website?: string;
  billingEmail: string;
}

interface UpdateClientInput {
  name?: string;
  industry?: string;
  website?: string;
  billingEmail?: string;
}

function getCursorOffset(cursor?: string): number {
  if (!cursor) return 0;
  return parseInt(Buffer.from(cursor, 'base64').toString('ascii'), 10);
}

function createCursor(offset: number): string {
  return Buffer.from(offset.toString()).toString('base64');
}

export const clientResolvers = {
  Query: {
    async clients(
      _: unknown,
      args: { pagination?: PaginationInput; filter?: ClientFilter },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? getCursorOffset(args.pagination.after)
        : 0;

      const whereClause: any = {
        tenantId: context.tenantId,
      };

      if (args.filter?.name) {
        whereClause.name = { contains: args.filter.name };
      }
      if (args.filter?.industry) {
        whereClause.industry = args.filter.industry;
      }
      if (args.filter?.status) {
        whereClause.status = args.filter.status;
      }

      const [clients, totalCount] = await Promise.all([
        context.prisma.client.findMany({
          where: whereClause,
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.client.count({ where: whereClause }),
      ]);

      const edges = clients.map((client, index) => ({
        node: client,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: clients,
        pageInfo: {
          hasNextPage: skip + take < totalCount,
          hasPreviousPage: skip > 0,
          startCursor: edges.length > 0 ? edges[0].cursor : null,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },

    async client(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      return context.dataloaders.clientLoader.load(args.id);
    },
  },

  Mutation: {
    async createClient(
      _: unknown,
      args: { input: CreateClientInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      if (context.user.role !== 'ADMIN') {
        throw new Error('Only admins can create clients');
      }

      const client = await context.prisma.client.create({
        data: {
          ...args.input,
          tenantId: context.tenantId!,
          status: 'ACTIVE',
        },
      });

      return client;
    },

    async updateClient(
      _: unknown,
      args: { id: string; input: UpdateClientInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const client = await context.prisma.client.findUnique({
        where: { id: args.id },
      });

      if (!client || client.tenantId !== context.tenantId) {
        throw new Error('Client not found');
      }

      if (context.user.role !== 'ADMIN' && client.id !== context.user.tenantId) {
        throw new Error('Not authorized to update this client');
      }

      const updated = await context.prisma.client.update({
        where: { id: args.id },
        data: args.input,
      });

      return updated;
    },

    async deleteClient(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      if (context.user.role !== 'ADMIN') {
        throw new Error('Only admins can delete clients');
      }

      const client = await context.prisma.client.findUnique({
        where: { id: args.id },
      });

      if (!client || client.tenantId !== context.tenantId) {
        throw new Error('Client not found');
      }

      await context.prisma.client.delete({
        where: { id: args.id },
      });

      return true;
    },
  },

  Client: {
    async contacts(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.contactsByClientIdLoader.load(parent.id);
    },

    async sites(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.site.findMany({
        where: { clientId: parent.id },
      });
    },

    async contracts(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.contract.findMany({
        where: { clientId: parent.id },
      });
    },

    async assets(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.assetsByClientIdLoader.load(parent.id);
    },

    async tickets(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.ticket.findMany({
        where: { clientId: parent.id },
      });
    },
  },
};

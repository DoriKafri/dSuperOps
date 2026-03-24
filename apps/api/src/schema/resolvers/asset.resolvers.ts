import { GraphQLContext } from '../../context';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface AssetFilter {
  type?: string;
  status?: string;
  clientId?: string;
  siteId?: string;
}

interface RegisterAssetInput {
  name: string;
  type: string;
  serialNumber?: string;
  ipAddress?: string;
  macAddress?: string;
  osVersion?: string;
  clientId: string;
  siteId?: string;
}

function getCursorOffset(cursor?: string): number {
  if (!cursor) return 0;
  return parseInt(Buffer.from(cursor, 'base64').toString('ascii'), 10);
}

function createCursor(offset: number): string {
  return Buffer.from(offset.toString()).toString('base64');
}

export const assetResolvers = {
  Query: {
    async assets(
      _: unknown,
      args: { pagination?: PaginationInput; filter?: AssetFilter },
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

      if (args.filter?.type) {
        whereClause.type = args.filter.type;
      }
      if (args.filter?.status) {
        whereClause.status = args.filter.status;
      }
      if (args.filter?.clientId) {
        whereClause.clientId = args.filter.clientId;
      }
      if (args.filter?.siteId) {
        whereClause.siteId = args.filter.siteId;
      }

      const [assets, totalCount] = await Promise.all([
        context.prisma.asset.findMany({
          where: whereClause,
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.asset.count({ where: whereClause }),
      ]);

      const edges = assets.map((asset, index) => ({
        node: asset,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: assets,
        pageInfo: {
          hasNextPage: skip + take < totalCount,
          hasPreviousPage: skip > 0,
          startCursor: edges.length > 0 ? edges[0].cursor : null,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },

    async asset(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const asset = await context.dataloaders.assetLoader.load(args.id);

      if (asset && asset.tenantId !== context.tenantId) {
        throw new Error('Not authorized');
      }

      return asset;
    },

    async assetsByClient(
      _: unknown,
      args: { clientId: string; pagination?: PaginationInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? getCursorOffset(args.pagination.after)
        : 0;

      const [assets, totalCount] = await Promise.all([
        context.prisma.asset.findMany({
          where: {
            clientId: args.clientId,
            tenantId: context.tenantId,
          },
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.asset.count({
          where: {
            clientId: args.clientId,
            tenantId: context.tenantId,
          },
        }),
      ]);

      const edges = assets.map((asset, index) => ({
        node: asset,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: assets,
        pageInfo: {
          hasNextPage: skip + take < totalCount,
          hasPreviousPage: skip > 0,
          startCursor: edges.length > 0 ? edges[0].cursor : null,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },
  },

  Mutation: {
    async registerAsset(
      _: unknown,
      args: { input: RegisterAssetInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const asset = await context.prisma.asset.create({
        data: {
          ...args.input,
          status: 'ACTIVE',
          tenantId: context.tenantId!,
        },
      });

      return asset;
    },

    async updateAsset(
      _: unknown,
      args: { id: string; input: any },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const asset = await context.prisma.asset.findUnique({
        where: { id: args.id },
      });

      if (!asset || asset.tenantId !== context.tenantId) {
        throw new Error('Asset not found');
      }

      const updated = await context.prisma.asset.update({
        where: { id: args.id },
        data: args.input,
      });

      return updated;
    },

    async retireAsset(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const asset = await context.prisma.asset.findUnique({
        where: { id: args.id },
      });

      if (!asset || asset.tenantId !== context.tenantId) {
        throw new Error('Asset not found');
      }

      const updated = await context.prisma.asset.update({
        where: { id: args.id },
        data: { status: 'RETIRED' },
      });

      return updated;
    },
  },

  Asset: {
    async client(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.clientLoader.load(parent.clientId);
    },

    async site(parent: any, _: unknown, context: GraphQLContext) {
      if (!parent.siteId) return null;
      return context.prisma.site.findUnique({
        where: { id: parent.siteId },
      });
    },

    async software(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.assetSoftware.findMany({
        where: { assetId: parent.id },
      });
    },

    async alerts(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.alert.findMany({
        where: { assetId: parent.id },
      });
    },

    disks(parent: any) {
      return parent.disks || [];
    },

    network(parent: any) {
      return parent.network || null;
    },
  },
};

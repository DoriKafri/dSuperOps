import { GraphQLContext } from '../../context';
import { SUBSCRIPTION_EVENTS } from '../../utils/pubsub';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface AlertFilter {
  severity?: string;
  status?: string;
  assetId?: string;
  createdAfter?: Date;
}

function getCursorOffset(cursor?: string): number {
  if (!cursor) return 0;
  return parseInt(Buffer.from(cursor, 'base64').toString('ascii'), 10);
}

function createCursor(offset: number): string {
  return Buffer.from(offset.toString()).toString('base64');
}

export const alertResolvers = {
  Query: {
    async alerts(
      _: unknown,
      args: { pagination?: PaginationInput; filter?: AlertFilter },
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

      if (args.filter?.severity) {
        whereClause.severity = args.filter.severity;
      }
      if (args.filter?.status) {
        whereClause.status = args.filter.status;
      }
      if (args.filter?.assetId) {
        whereClause.assetId = args.filter.assetId;
      }
      if (args.filter?.createdAfter) {
        whereClause.createdAt = { gte: args.filter.createdAfter };
      }

      const [alerts, totalCount] = await Promise.all([
        context.prisma.alert.findMany({
          where: whereClause,
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.alert.count({ where: whereClause }),
      ]);

      const edges = alerts.map((alert, index) => ({
        node: alert,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: alerts,
        pageInfo: {
          hasNextPage: skip + take < totalCount,
          hasPreviousPage: skip > 0,
          startCursor: edges.length > 0 ? edges[0].cursor : null,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },

    async activeAlerts(_: unknown, __: unknown, context: GraphQLContext) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      return context.prisma.alert.findMany({
        where: {
          status: { in: ['NEW', 'ACKNOWLEDGED'] },
          tenantId: context.tenantId,
        },
        orderBy: { createdAt: 'desc' },
      });
    },
  },

  Mutation: {
    async acknowledgeAlert(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const alert = await context.prisma.alert.findUnique({
        where: { id: args.id },
      });

      if (!alert || alert.tenantId !== context.tenantId) {
        throw new Error('Alert not found');
      }

      const updated = await context.prisma.alert.update({
        where: { id: args.id },
        data: {
          status: 'ACKNOWLEDGED',
          acknowledgedAt: new Date(),
          acknowledgedBy: context.user.userId,
        },
      });

      return updated;
    },

    async resolveAlert(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const alert = await context.prisma.alert.findUnique({
        where: { id: args.id },
      });

      if (!alert || alert.tenantId !== context.tenantId) {
        throw new Error('Alert not found');
      }

      const updated = await context.prisma.alert.update({
        where: { id: args.id },
        data: {
          status: 'RESOLVED',
          resolvedAt: new Date(),
          resolvedBy: context.user.userId,
        },
      });

      return updated;
    },

    async suppressAlert(
      _: unknown,
      args: { id: string; until: Date },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const alert = await context.prisma.alert.findUnique({
        where: { id: args.id },
      });

      if (!alert || alert.tenantId !== context.tenantId) {
        throw new Error('Alert not found');
      }

      const updated = await context.prisma.alert.update({
        where: { id: args.id },
        data: {
          status: 'SUPPRESSED',
          suppressedAt: new Date(),
          suppressedUntil: args.until,
        },
      });

      return updated;
    },
  },

  Subscription: {
    alertCreated: {
      subscribe: (_: unknown, __: unknown, context: GraphQLContext) => {
        if (!context.user) {
          throw new Error('Must be authenticated');
        }

        return context.pubsub.asyncIterator([SUBSCRIPTION_EVENTS.ALERT_CREATED]);
      },
    },
  },

  Alert: {
    async asset(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.assetLoader.load(parent.assetId);
    },
  },
};

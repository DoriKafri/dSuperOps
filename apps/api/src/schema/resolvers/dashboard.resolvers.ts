import { GraphQLContext } from '../../context';

interface DateRange {
  start: Date;
  end: Date;
}

export const dashboardResolvers = {
  Query: {
    async dashboardWidgets(
      _: unknown,
      args: { dashboardId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const dashboard = await context.prisma.dashboard.findUnique({
        where: { id: args.dashboardId },
      });

      if (!dashboard || dashboard.tenantId !== context.tenantId) {
        throw new Error('Dashboard not found');
      }

      return context.prisma.widget.findMany({
        where: { dashboardId: args.dashboardId },
        orderBy: { position: 'asc' },
      });
    },

    async reportData(
      _: unknown,
      args: { dateRange: DateRange },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      // Aggregate data for the report
      const [ticketCount, alertCount, assetCount, averageResolutionTime] =
        await Promise.all([
          context.prisma.ticket.count({
            where: {
              tenantId: context.tenantId,
              createdAt: {
                gte: args.dateRange.start,
                lte: args.dateRange.end,
              },
            },
          }),
          context.prisma.alert.count({
            where: {
              tenantId: context.tenantId,
              createdAt: {
                gte: args.dateRange.start,
                lte: args.dateRange.end,
              },
            },
          }),
          context.prisma.asset.count({
            where: {
              tenantId: context.tenantId,
            },
          }),
          // Calculate average resolution time for resolved tickets
          context.prisma.ticket.findMany({
            where: {
              tenantId: context.tenantId,
              status: 'RESOLVED',
              resolvedAt: {
                gte: args.dateRange.start,
                lte: args.dateRange.end,
              },
            },
            select: {
              createdAt: true,
              resolvedAt: true,
            },
          }),
        ]);

      const avgResolution =
        averageResolutionTime.length > 0
          ? averageResolutionTime.reduce((sum, ticket) => {
              if (ticket.resolvedAt) {
                return (
                  sum +
                  (ticket.resolvedAt.getTime() -
                    ticket.createdAt.getTime())
                );
              }
              return sum;
            }, 0) / averageResolutionTime.length
          : 0;

      return {
        ticketCount,
        alertCount,
        assetCount,
        averageResolutionTimeMs: Math.round(avgResolution),
        dateRange: args.dateRange,
        generatedAt: new Date().toISOString(),
      };
    },
  },

  Dashboard: {
    async user(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.userLoader.load(parent.userId);
    },

    async widgets(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.widget.findMany({
        where: { dashboardId: parent.id },
        orderBy: { position: 'asc' },
      });
    },
  },

  Widget: {
    async dashboard(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.dashboard.findUnique({
        where: { id: parent.dashboardId },
      });
    },
  },
};

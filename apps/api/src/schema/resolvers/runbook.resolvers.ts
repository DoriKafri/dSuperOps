import { GraphQLContext } from '../../context';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface CreateRunbookInput {
  name: string;
  description?: string;
  trigger: string;
  steps: any[];
}

export const runbookResolvers = {
  Query: {
    async runbooks(
      _: unknown,
      args: { pagination?: PaginationInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? parseInt(Buffer.from(args.pagination.after, 'base64').toString('ascii'), 10)
        : 0;

      return context.prisma.runbook.findMany({
        where: { tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },

    async runbookExecutions(
      _: unknown,
      args: { runbookId: string; pagination?: PaginationInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? parseInt(Buffer.from(args.pagination.after, 'base64').toString('ascii'), 10)
        : 0;

      return context.prisma.runbookExecution.findMany({
        where: { runbookId: args.runbookId, tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },
  },

  Mutation: {
    async createRunbook(
      _: unknown,
      args: { input: CreateRunbookInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const runbook = await context.prisma.runbook.create({
        data: {
          ...args.input,
          isActive: true,
          tenantId: context.tenantId!,
        },
      });

      return runbook;
    },

    async executeRunbook(
      _: unknown,
      args: { runbookId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const runbook = await context.prisma.runbook.findUnique({
        where: { id: args.runbookId },
      });

      if (!runbook || runbook.tenantId !== context.tenantId) {
        throw new Error('Runbook not found');
      }

      if (!runbook.isActive) {
        throw new Error('Runbook is not active');
      }

      const execution = await context.prisma.runbookExecution.create({
        data: {
          runbookId: args.runbookId,
          status: 'RUNNING',
          startedAt: new Date(),
          tenantId: context.tenantId!,
        },
      });

      // Simulate runbook execution
      setTimeout(async () => {
        await context.prisma.runbookExecution.update({
          where: { id: execution.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
            output: { message: 'Runbook executed successfully' },
          },
        });
      }, 2000);

      return execution;
    },
  },

  Runbook: {
    async executions(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.runbookExecution.findMany({
        where: { runbookId: parent.id },
      });
    },
  },

  RunbookExecution: {
    async runbook(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.runbook.findUnique({
        where: { id: parent.runbookId },
      });
    },
  },
};

import { GraphQLContext } from '../../context';
import { SUBSCRIPTION_EVENTS } from '../../utils/pubsub';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface CreateScriptInput {
  name: string;
  description?: string;
  language: string;
  content: string;
  parameters?: any;
}

export const scriptResolvers = {
  Query: {
    async scripts(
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

      return context.prisma.script.findMany({
        where: { tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },

    async scriptExecutionHistory(
      _: unknown,
      args: { scriptId: string; pagination?: PaginationInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? parseInt(Buffer.from(args.pagination.after, 'base64').toString('ascii'), 10)
        : 0;

      return context.prisma.scriptExecution.findMany({
        where: { scriptId: args.scriptId, tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },
  },

  Mutation: {
    async createScript(
      _: unknown,
      args: { input: CreateScriptInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const script = await context.prisma.script.create({
        data: {
          ...args.input,
          tenantId: context.tenantId!,
        },
      });

      return script;
    },

    async executeScript(
      _: unknown,
      args: { scriptId: string; assetId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const script = await context.prisma.script.findUnique({
        where: { id: args.scriptId },
      });

      if (!script || script.tenantId !== context.tenantId) {
        throw new Error('Script not found');
      }

      const asset = await context.prisma.asset.findUnique({
        where: { id: args.assetId },
      });

      if (!asset || asset.tenantId !== context.tenantId) {
        throw new Error('Asset not found');
      }

      const execution = await context.prisma.scriptExecution.create({
        data: {
          scriptId: args.scriptId,
          assetId: args.assetId,
          status: 'RUNNING',
          startedAt: new Date(),
          tenantId: context.tenantId!,
        },
      });

      // Simulate script execution (in production, queue this for actual execution)
      setTimeout(async () => {
        await context.prisma.scriptExecution.update({
          where: { id: execution.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
            output: 'Script executed successfully',
            exitCode: 0,
          },
        });

        // Publish subscription event
        context.pubsub.publish(SUBSCRIPTION_EVENTS.SCRIPT_OUTPUT, {
          scriptOutput: 'Script completed',
        });
      }, 1000);

      return execution;
    },
  },

  Script: {
    async executions(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.scriptExecution.findMany({
        where: { scriptId: parent.id },
      });
    },
  },

  ScriptExecution: {
    async script(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.script.findUnique({
        where: { id: parent.scriptId },
      });
    },

    async asset(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.assetLoader.load(parent.assetId);
    },
  },

  Subscription: {
    scriptOutput: {
      subscribe: (_: unknown, args: { executionId: string }, context: GraphQLContext) => {
        if (!context.user) {
          throw new Error('Must be authenticated');
        }

        return context.pubsub.asyncIterator([SUBSCRIPTION_EVENTS.SCRIPT_OUTPUT]);
      },
    },
  },
};

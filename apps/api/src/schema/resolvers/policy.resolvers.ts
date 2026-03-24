import { GraphQLContext } from '../../context';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface CreatePolicyInput {
  name: string;
  type: string;
  description?: string;
  content: string;
}

export const policyResolvers = {
  Query: {
    async policies(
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

      return context.prisma.policy.findMany({
        where: { tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },

    async policy(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const policy = await context.prisma.policy.findUnique({
        where: { id: args.id },
      });

      if (policy && policy.tenantId !== context.tenantId) {
        throw new Error('Not authorized');
      }

      return policy;
    },
  },

  Mutation: {
    async createPolicy(
      _: unknown,
      args: { input: CreatePolicyInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      if (context.user.role !== 'ADMIN') {
        throw new Error('Only admins can create policies');
      }

      const policy = await context.prisma.policy.create({
        data: {
          ...args.input,
          isActive: true,
          tenantId: context.tenantId!,
        },
      });

      return policy;
    },

    async assignPolicy(
      _: unknown,
      args: { policyId: string; assetId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const policy = await context.prisma.policy.findUnique({
        where: { id: args.policyId },
      });

      if (!policy || policy.tenantId !== context.tenantId) {
        throw new Error('Policy not found');
      }

      const asset = await context.prisma.asset.findUnique({
        where: { id: args.assetId },
      });

      if (!asset || asset.tenantId !== context.tenantId) {
        throw new Error('Asset not found');
      }

      // Create assignment record (depends on your schema)
      // For now, just return the policy
      return policy;
    },
  },

  Policy: {
    async assignedAssets(parent: any, _: unknown, context: GraphQLContext) {
      // This would require a junction table in your schema
      // For now, return empty array
      return [];
    },
  },
};

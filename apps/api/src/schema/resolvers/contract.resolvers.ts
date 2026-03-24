import { GraphQLContext } from '../../context';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface CreateContractInput {
  contractNumber: string;
  clientId: string;
  type: string;
  startDate: Date;
  endDate: Date;
  value: number;
  billingCycle: string;
  description?: string;
}

export const contractResolvers = {
  Query: {
    async contracts(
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

      return context.prisma.contract.findMany({
        where: { tenantId: context.tenantId },
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      });
    },

    async contract(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const contract = await context.prisma.contract.findUnique({
        where: { id: args.id },
      });

      if (contract && contract.tenantId !== context.tenantId) {
        throw new Error('Not authorized');
      }

      return contract;
    },
  },

  Mutation: {
    async createContract(
      _: unknown,
      args: { input: CreateContractInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const contract = await context.prisma.contract.create({
        data: {
          ...args.input,
          status: 'ACTIVE',
          tenantId: context.tenantId!,
        },
      });

      return contract;
    },

    async generateInvoice(
      _: unknown,
      args: { contractId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const contract = await context.prisma.contract.findUnique({
        where: { id: args.contractId },
      });

      if (!contract || contract.tenantId !== context.tenantId) {
        throw new Error('Contract not found');
      }

      // Generate invoice number
      const invoiceCount = await context.prisma.invoice.count({
        where: { contractId: args.contractId },
      });

      const invoiceNumber = `INV-${args.contractId.substring(0, 4)}-${Date.now()}`;

      const invoice = await context.prisma.invoice.create({
        data: {
          invoiceNumber,
          contractId: args.contractId,
          status: 'DRAFT',
          amount: contract.value,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          tenantId: context.tenantId!,
        },
      });

      // Create line item
      await context.prisma.invoiceLineItem.create({
        data: {
          invoiceId: invoice.id,
          description: `${contract.type} Services - ${contract.contractNumber}`,
          quantity: 1,
          unitPrice: contract.value,
          total: contract.value,
        },
      });

      return context.prisma.invoice.findUnique({
        where: { id: invoice.id },
      });
    },
  },

  Contract: {
    async client(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.clientLoader.load(parent.clientId);
    },

    async invoices(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.invoice.findMany({
        where: { contractId: parent.id },
      });
    },
  },

  Invoice: {
    async contract(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.contract.findUnique({
        where: { id: parent.contractId },
      });
    },

    async lineItems(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.invoiceLineItem.findMany({
        where: { invoiceId: parent.id },
      });
    },
  },
};

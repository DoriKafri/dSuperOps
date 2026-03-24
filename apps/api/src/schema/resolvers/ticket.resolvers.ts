import { GraphQLContext } from '../../context';
import { SUBSCRIPTION_EVENTS } from '../../utils/pubsub';

interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

interface TicketFilter {
  status?: string;
  priority?: string;
  clientId?: string;
  assigneeId?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

interface CreateTicketInput {
  title: string;
  description: string;
  clientId: string;
  priority: string;
  assigneeId?: string;
  siteId?: string;
  sLAPolicyId?: string;
}

interface UpdateTicketInput {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
}

interface TimeEntryInput {
  ticketId: string;
  duration: number;
  billable: boolean;
  description?: string;
}

function getCursorOffset(cursor?: string): number {
  if (!cursor) return 0;
  return parseInt(Buffer.from(cursor, 'base64').toString('ascii'), 10);
}

function createCursor(offset: number): string {
  return Buffer.from(offset.toString()).toString('base64');
}

export const ticketResolvers = {
  Query: {
    async tickets(
      _: unknown,
      args: { pagination?: PaginationInput; filter?: TicketFilter },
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

      if (args.filter?.status) {
        whereClause.status = args.filter.status;
      }
      if (args.filter?.priority) {
        whereClause.priority = args.filter.priority;
      }
      if (args.filter?.clientId) {
        whereClause.clientId = args.filter.clientId;
      }
      if (args.filter?.assigneeId) {
        whereClause.assigneeId = args.filter.assigneeId;
      }
      if (args.filter?.createdAfter || args.filter?.createdBefore) {
        whereClause.createdAt = {};
        if (args.filter.createdAfter) {
          whereClause.createdAt.gte = args.filter.createdAfter;
        }
        if (args.filter.createdBefore) {
          whereClause.createdAt.lte = args.filter.createdBefore;
        }
      }

      const [tickets, totalCount] = await Promise.all([
        context.prisma.ticket.findMany({
          where: whereClause,
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.ticket.count({ where: whereClause }),
      ]);

      const edges = tickets.map((ticket, index) => ({
        node: ticket,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: tickets,
        pageInfo: {
          hasNextPage: skip + take < totalCount,
          hasPreviousPage: skip > 0,
          startCursor: edges.length > 0 ? edges[0].cursor : null,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },

    async ticket(
      _: unknown,
      args: { id: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.dataloaders.ticketLoader.load(args.id);

      if (ticket && ticket.tenantId !== context.tenantId) {
        throw new Error('Not authorized');
      }

      return ticket;
    },

    async ticketsByStatus(
      _: unknown,
      args: { status: string; pagination?: PaginationInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const take = args.pagination?.first || 10;
      const skip = args.pagination?.after
        ? getCursorOffset(args.pagination.after)
        : 0;

      const [tickets, totalCount] = await Promise.all([
        context.prisma.ticket.findMany({
          where: {
            status: args.status,
            tenantId: context.tenantId,
          },
          take,
          skip,
          orderBy: { createdAt: 'desc' },
        }),
        context.prisma.ticket.count({
          where: {
            status: args.status,
            tenantId: context.tenantId,
          },
        }),
      ]);

      const edges = tickets.map((ticket, index) => ({
        node: ticket,
        cursor: createCursor(skip + index),
      }));

      return {
        edges,
        nodes: tickets,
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
    async createTicket(
      _: unknown,
      args: { input: CreateTicketInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.prisma.ticket.create({
        data: {
          ...args.input,
          status: 'OPEN',
          requesterId: context.user.userId,
          tenantId: context.tenantId!,
        },
      });

      return ticket;
    },

    async updateTicket(
      _: unknown,
      args: { id: string; input: UpdateTicketInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.prisma.ticket.findUnique({
        where: { id: args.id },
      });

      if (!ticket || ticket.tenantId !== context.tenantId) {
        throw new Error('Ticket not found');
      }

      const updated = await context.prisma.ticket.update({
        where: { id: args.id },
        data: args.input,
      });

      // Publish subscription event
      context.pubsub.publish(SUBSCRIPTION_EVENTS.TICKET_UPDATED, {
        ticketUpdated: updated,
      });

      return updated;
    },

    async assignTicket(
      _: unknown,
      args: { ticketId: string; userId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.prisma.ticket.findUnique({
        where: { id: args.ticketId },
      });

      if (!ticket || ticket.tenantId !== context.tenantId) {
        throw new Error('Ticket not found');
      }

      const updated = await context.prisma.ticket.update({
        where: { id: args.ticketId },
        data: { assigneeId: args.userId },
      });

      context.pubsub.publish(SUBSCRIPTION_EVENTS.TICKET_UPDATED, {
        ticketUpdated: updated,
      });

      return updated;
    },

    async addTicketNote(
      _: unknown,
      args: { ticketId: string; content: string; isPublic: boolean },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.prisma.ticket.findUnique({
        where: { id: args.ticketId },
      });

      if (!ticket || ticket.tenantId !== context.tenantId) {
        throw new Error('Ticket not found');
      }

      const note = await context.prisma.ticketNote.create({
        data: {
          ticketId: args.ticketId,
          content: args.content,
          isPublic: args.isPublic,
          authorId: context.user.userId,
        },
      });

      return note;
    },

    async mergeTickets(
      _: unknown,
      args: { sourceId: string; targetId: string },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const sourceTicket = await context.prisma.ticket.findUnique({
        where: { id: args.sourceId },
      });

      const targetTicket = await context.prisma.ticket.findUnique({
        where: { id: args.targetId },
      });

      if (
        !sourceTicket ||
        !targetTicket ||
        sourceTicket.tenantId !== context.tenantId ||
        targetTicket.tenantId !== context.tenantId
      ) {
        throw new Error('Tickets not found');
      }

      // Move notes from source to target
      await context.prisma.ticketNote.updateMany({
        where: { ticketId: args.sourceId },
        data: { ticketId: args.targetId },
      });

      // Move time entries from source to target
      await context.prisma.timeEntry.updateMany({
        where: { ticketId: args.sourceId },
        data: { ticketId: args.targetId },
      });

      // Close source ticket
      const updated = await context.prisma.ticket.update({
        where: { id: args.sourceId },
        data: { status: 'CLOSED' },
      });

      return updated;
    },

    async addTimeEntry(
      _: unknown,
      args: { input: TimeEntryInput },
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const ticket = await context.prisma.ticket.findUnique({
        where: { id: args.input.ticketId },
      });

      if (!ticket || ticket.tenantId !== context.tenantId) {
        throw new Error('Ticket not found');
      }

      const timeEntry = await context.prisma.timeEntry.create({
        data: {
          ...args.input,
          userId: context.user.userId,
        },
      });

      return timeEntry;
    },
  },

  Ticket: {
    async client(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.clientLoader.load(parent.clientId);
    },

    async assignee(parent: any, _: unknown, context: GraphQLContext) {
      if (!parent.assigneeId) return null;
      return context.dataloaders.userLoader.load(parent.assigneeId);
    },

    async requester(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.userLoader.load(parent.requesterId);
    },

    async notes(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.ticketNotesByTicketIdLoader.load(parent.id);
    },

    async timeEntries(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.timeEntriesByTicketIdLoader.load(parent.id);
    },

    async activities(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.activity.findMany({
        where: { ticketId: parent.id },
      });
    },

    async attachments(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.attachment.findMany({
        where: { ticketId: parent.id },
      });
    },
  },

  TicketNote: {
    async author(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.userLoader.load(parent.authorId);
    },

    async attachments(parent: any, _: unknown, context: GraphQLContext) {
      return context.prisma.attachment.findMany({
        where: { ticketNoteId: parent.id },
      });
    },
  },

  TimeEntry: {
    async user(parent: any, _: unknown, context: GraphQLContext) {
      return context.dataloaders.userLoader.load(parent.userId);
    },
  },
};

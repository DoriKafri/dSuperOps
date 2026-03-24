import { authResolvers } from './auth.resolvers';
import { clientResolvers } from './client.resolvers';
import { ticketResolvers } from './ticket.resolvers';
import { assetResolvers } from './asset.resolvers';
import { alertResolvers } from './alert.resolvers';
import { contractResolvers } from './contract.resolvers';
import { scriptResolvers } from './script.resolvers';
import { policyResolvers } from './policy.resolvers';
import { runbookResolvers } from './runbook.resolvers';
import { dashboardResolvers } from './dashboard.resolvers';
import { GraphQLScalarType } from 'graphql';

// Custom scalar resolvers
const dateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'ISO 8601 DateTime scalar type',
  serialize(value: any) {
    if (value instanceof Date) {
      return value.toISOString();
    }
    return value;
  },
  parseValue(value: any) {
    if (typeof value === 'string') {
      return new Date(value);
    }
    return value;
  },
  parseLiteral(ast: any) {
    if (ast.kind === 3) {
      // StringValue
      return new Date(ast.value);
    }
    return null;
  },
});

const jsonScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'JSON scalar type',
  serialize(value: any) {
    return value;
  },
  parseValue(value: any) {
    return value;
  },
  parseLiteral(ast: any) {
    if (ast.kind === 6) {
      // ObjectValue
      return JSON.parse(JSON.stringify(ast));
    }
    return null;
  },
});

export const resolvers = {
  DateTime: dateTimeScalar,
  JSON: jsonScalar,

  Query: {
    ...authResolvers.Query,
    ...clientResolvers.Query,
    ...ticketResolvers.Query,
    ...assetResolvers.Query,
    ...alertResolvers.Query,
    ...contractResolvers.Query,
    ...scriptResolvers.Query,
    ...policyResolvers.Query,
    ...runbookResolvers.Query,
    ...dashboardResolvers.Query,
  },

  Mutation: {
    ...authResolvers.Mutation,
    ...clientResolvers.Mutation,
    ...ticketResolvers.Mutation,
    ...assetResolvers.Mutation,
    ...alertResolvers.Mutation,
    ...contractResolvers.Mutation,
    ...scriptResolvers.Mutation,
    ...policyResolvers.Mutation,
    ...runbookResolvers.Mutation,
  },

  Subscription: {
    ...alertResolvers.Subscription,
    ...scriptResolvers.Subscription,
  },

  User: authResolvers.User,
  Client: clientResolvers.Client,
  Ticket: ticketResolvers.Ticket,
  TicketNote: ticketResolvers.TicketNote,
  TimeEntry: ticketResolvers.TimeEntry,
  Asset: assetResolvers.Asset,
  Alert: alertResolvers.Alert,
  Contract: contractResolvers.Contract,
  Invoice: contractResolvers.Invoice,
  Script: scriptResolvers.Script,
  ScriptExecution: scriptResolvers.ScriptExecution,
  Policy: policyResolvers.Policy,
  Runbook: runbookResolvers.Runbook,
  RunbookExecution: runbookResolvers.RunbookExecution,
  Dashboard: dashboardResolvers.Dashboard,
  Widget: dashboardResolvers.Widget,
};

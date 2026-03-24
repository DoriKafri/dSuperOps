import { PubSub } from 'graphql-subscriptions';

export const pubsub = new PubSub();

// Subscription event types
export const SUBSCRIPTION_EVENTS = {
  ALERT_CREATED: 'ALERT_CREATED',
  TICKET_UPDATED: 'TICKET_UPDATED',
  AGENT_HEARTBEAT: 'AGENT_HEARTBEAT',
  SCRIPT_OUTPUT: 'SCRIPT_OUTPUT',
  PATCH_DEPLOY_PROGRESS: 'PATCH_DEPLOY_PROGRESS',
} as const;

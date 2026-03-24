import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { PubSub } from 'graphql-subscriptions';
import { createDataLoaders } from './utils/dataloaders';

export interface AuthPayload {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
}

export interface GraphQLContext {
  user: AuthPayload | null;
  tenantId: string | null;
  prisma: PrismaClient;
  pubsub: PubSub;
  dataloaders: ReturnType<typeof createDataLoaders>;
}

const prisma = new PrismaClient();
const pubsub = new PubSub();

export async function createContext({
  req,
}: {
  req: Request;
}): Promise<GraphQLContext> {
  let user: AuthPayload | null = null;
  let tenantId: string | null = null;

  try {
    // Extract token from Authorization header or cookies
    const authHeader = req.headers.authorization;
    let token: string | null = null;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      const secret = process.env.JWT_SECRET || 'dev-secret';
      const decoded = jwt.verify(token, secret) as AuthPayload;
      user = decoded;
      tenantId = decoded.tenantId;
    }
  } catch (error) {
    // Invalid or expired token - continue as unauthenticated
    console.debug('Token verification failed:', (error as Error).message);
  }

  return {
    user,
    tenantId,
    prisma,
    pubsub,
    dataloaders: createDataLoaders(prisma, tenantId),
  };
}

export { prisma, pubsub };

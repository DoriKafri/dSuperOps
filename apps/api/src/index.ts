import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/lib/use/ws';
import { createServer } from 'http';
import { typeDefs } from './schema/typeDefs';
import { resolvers } from './schema/resolvers';
import { createContext } from './context';

const PORT = process.env.PORT || 4000;
const NODE_ENV = process.env.NODE_ENV || 'development';

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  // Middleware
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Create Apollo Server
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: NODE_ENV === 'development',
    // Production: disable introspection
    // Development: enable for debugging
    plugins: [
      {
        async serverWillStart() {
          console.log(`Apollo Server starting in ${NODE_ENV} mode`);
          return {
            async drainServer() {
              await new Promise<void>((resolve) => {
                httpServer.close(resolve);
              });
            },
          };
        },
        async requestDidResolveOperation(context: any) {
          // Log GraphQL operations in development
          if (NODE_ENV === 'development') {
            console.debug(
              `Operation: ${context.operationName || 'Anonymous'}`
            );
          }
        },
      },
    ],
  });

  // Start Apollo Server
  await server.start();

  // WebSocket setup for subscriptions
  const wsServer = new WebSocketServer({ server: httpServer, path: '/graphql' });

  useServer(
    {
      schema: server.schema,
      context: async (ctx: any) => {
        return createContext({ req: ctx.extra.request });
      },
    },
    wsServer
  );

  // Apply Apollo middleware to Express
  app.use(
    '/graphql',
    expressMiddleware(server, {
      context: async ({ req }) => {
        return createContext({ req });
      },
    })
  );

  // Error handling middleware
  app.use((err: any, _req: Request, res: Response) => {
    console.error('Error:', err);
    res.status(500).json({
      error: NODE_ENV === 'development' ? err.message : 'Internal server error',
    });
  });

  // Start HTTP server
  return new Promise((resolve) => {
    httpServer.listen(PORT, () => {
      console.log(`GraphQL API Gateway running on http://localhost:${PORT}/graphql`);
      console.log(`WebSocket subscriptions available on ws://localhost:${PORT}/graphql`);
      console.log(`Health check available on http://localhost:${PORT}/health`);
      resolve(httpServer);
    });
  });
}

// Start the server
startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

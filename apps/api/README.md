# dSuperOps GraphQL API Gateway

A comprehensive GraphQL API gateway for the dSuperOps managed services platform, built with Apollo Server 4, Express, and TypeScript.

## Features

- **Apollo Server 4** with Express integration
- **WebSocket subscriptions** for real-time updates
- **JWT-based authentication** with refresh tokens
- **DataLoader** for N+1 query prevention
- **Tenant isolation** with automatic filtering
- **GraphQL subscriptions** for alerts, tickets, and script execution
- **Comprehensive schema** covering all dSuperOps entities
- **TypeScript** for type safety
- **Development and production modes**

## Architecture

### Core Components

1. **Schema** (`src/schema/`)
   - `typeDefs.ts` - Complete GraphQL type definitions
   - `resolvers/` - Modular resolver implementations
     - `auth.resolvers.ts` - Authentication mutations and queries
     - `client.resolvers.ts` - Client management
     - `ticket.resolvers.ts` - Ticket operations with N+1 prevention
     - `asset.resolvers.ts` - Asset management
     - `alert.resolvers.ts` - Alert handling and subscriptions
     - `contract.resolvers.ts` - Contract and invoice management
     - `script.resolvers.ts` - Script execution
     - `policy.resolvers.ts` - Policy management
     - `runbook.resolvers.ts` - Runbook automation
     - `dashboard.resolvers.ts` - Dashboard and reporting

2. **Context** (`src/context.ts`)
   - JWT verification and extraction
   - User loading from database
   - DataLoader initialization
   - PubSub setup for subscriptions

3. **Utilities**
   - `utils/dataloaders.ts` - Batch query optimization
   - `utils/pubsub.ts` - Subscription event management

4. **Server** (`src/index.ts`)
   - Apollo Server 4 setup
   - HTTP and WebSocket servers
   - Express middleware integration
   - Error handling

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL database
- Prisma client

### Installation

```bash
npm install
```

### Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update environment variables:
```env
JWT_SECRET=your-secret-key
DATABASE_URL=postgresql://user:password@localhost:5432/dSuperOps
NODE_ENV=development
```

## Development

Start the development server with hot reload:

```bash
npm run dev
```

The server will be available at:
- GraphQL endpoint: `http://localhost:4000/graphql`
- WebSocket subscriptions: `ws://localhost:4000/graphql`
- Health check: `http://localhost:4000/health`

## Building

Build TypeScript to JavaScript:

```bash
npm run build
```

## Production

Start the production server:

```bash
npm start
```

Features disabled in production:
- GraphQL introspection (security)
- Debug logging

## API Endpoints

### HTTP Endpoints

- `POST /graphql` - GraphQL queries and mutations
- `GET /health` - Health check

### WebSocket Endpoint

- `ws://localhost:4000/graphql` - GraphQL subscriptions

## Authentication

### Login

```graphql
mutation {
  login(email: "user@example.com", password: "password") {
    accessToken
    refreshToken
    expiresIn
  }
}
```

### Refresh Token

```graphql
mutation {
  refreshToken(refreshToken: "refresh-token") {
    accessToken
    refreshToken
    expiresIn
  }
}
```

### API Key Generation

```graphql
mutation {
  generateApiToken(name: "My API Key") {
    id
    key
    name
    createdAt
  }
}
```

## Subscriptions

### Alert Created

```graphql
subscription {
  alertCreated {
    id
    title
    severity
    assetId
  }
}
```

### Ticket Updated

```graphql
subscription {
  ticketUpdated(ticketId: "ticket-id") {
    id
    status
    title
    updatedAt
  }
}
```

### Script Output

```graphql
subscription {
  scriptOutput(executionId: "execution-id")
}
```

## Query Examples

### Get Current User

```graphql
query {
  me {
    id
    email
    firstName
    lastName
    role
  }
}
```

### List Clients (Paginated)

```graphql
query {
  clients(pagination: { first: 10 }) {
    edges {
      cursor
      node {
        id
        name
        industry
        billingEmail
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
```

### Get Tickets by Status

```graphql
query {
  ticketsByStatus(status: OPEN, pagination: { first: 20 }) {
    nodes {
      id
      title
      priority
      assignee {
        firstName
        lastName
        email
      }
      client {
        name
      }
    }
  }
}
```

### Get Active Alerts

```graphql
query {
  activeAlerts {
    id
    title
    severity
    monitorType
    asset {
      name
      ipAddress
    }
  }
}
```

## Mutations Examples

### Create Ticket

```graphql
mutation {
  createTicket(
    input: {
      title: "Network connectivity issue"
      description: "Unable to connect to server"
      clientId: "client-id"
      priority: HIGH
      assigneeId: "user-id"
    }
  ) {
    id
    title
    status
    createdAt
  }
}
```

### Register Asset

```graphql
mutation {
  registerAsset(
    input: {
      name: "Server-01"
      type: SERVER
      ipAddress: "192.168.1.10"
      osVersion: "Windows Server 2022"
      clientId: "client-id"
    }
  ) {
    id
    name
    status
    ipAddress
  }
}
```

### Execute Script

```graphql
mutation {
  executeScript(scriptId: "script-id", assetId: "asset-id") {
    id
    status
    startedAt
  }
}
```

## Performance

### N+1 Query Prevention

All resolvers use DataLoader for batch loading:
- User loading
- Client loading
- Asset loading
- Ticket loading
- Contact loading

This prevents N+1 query problems in nested resolvers.

### Pagination

All list queries support cursor-based pagination:
- `first` / `after` - Forward pagination
- `last` / `before` - Backward pagination
- Cursor encoding/decoding included

## Error Handling

The API provides consistent error responses:

```json
{
  "errors": [
    {
      "message": "Must be authenticated",
      "extensions": {
        "code": "UNAUTHENTICATED"
      }
    }
  ]
}
```

## Testing

Run tests with:

```bash
npm test
```

Run tests with UI:

```bash
npm run test:ui
```

## Security Features

1. **Authentication**
   - JWT-based with configurable expiration
   - Refresh tokens for extended sessions
   - API key generation for service integrations

2. **Authorization**
   - Role-based access control
   - Tenant isolation on all queries
   - Field-level authorization checks

3. **Input Validation**
   - GraphQL type validation
   - Custom scalar validators
   - Rate limiting ready

4. **Production Security**
   - Introspection disabled in production
   - Helmet security headers
   - CORS configuration

## Database Schema

The API requires the following Prisma models:
- User
- Tenant
- Client
- Contact
- Site
- Ticket
- TicketNote
- TimeEntry
- Activity
- Attachment
- Contract
- Invoice
- InvoiceLineItem
- Asset
- AssetSoftware
- Alert
- Policy
- Script
- ScriptExecution
- Patch
- Runbook
- RunbookExecution
- Dashboard
- Widget
- Document
- Project
- ProjectTask
- Notification
- ApiKey

## Contributing

1. Follow TypeScript best practices
2. Add tests for new resolvers
3. Update type definitions in schema
4. Maintain tenant isolation checks

## License

Proprietary - dSuperOps

# dSuperOps

**Develeap SuperOps** - A comprehensive Managed Service Provider (MSP) platform built for modern IT operations, service delivery, and customer management.

dSuperOps streamlines ticket management, service delivery, asset tracking, and billing for IT service providers. With integrated automation, intelligent routing, and actionable insights, dSuperOps helps MSPs scale their operations efficiently.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Web Browser                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Next.js Web Application                        │
│  (TypeScript, React, Server Components, Tailwind CSS)           │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│  API Server      │ │  Job Queue       │ │  Webhooks        │
│  (tRPC/REST)     │ │  (Bull Queue)    │ │  Receivers       │
└──────────────────┘ └──────────────────┘ └──────────────────┘
        │                    │                    │
        └────────────────────┼────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│  PostgreSQL      │ │  Redis Cache     │ │  File Storage    │
│  (Prisma ORM)    │ │  & Sessions      │ │  (Local/S3)      │
└──────────────────┘ └──────────────────┘ └──────────────────┘
        │
        └─────────────────────┬──────────────────────┐
                              │                      │
                              ▼                      ▼
                    ┌──────────────────┐  ┌──────────────────┐
                    │  Agent Service   │  │  Mobile App      │
                    │  (Go Binary)     │  │  (React Native)  │
                    └──────────────────┘  └──────────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js, React 18, TypeScript | Web application UI |
| **Styling** | Tailwind CSS, Shadcn/ui | Component styling & design system |
| **Backend API** | tRPC, Node.js, TypeScript | Type-safe API layer |
| **Database** | PostgreSQL 16, Prisma ORM | Data persistence |
| **Cache/Sessions** | Redis 7 | Caching, sessions, job queuing |
| **Jobs** | Bull Queue | Background job processing |
| **Agent** | Go 1.22 | Lightweight remote service agent |
| **Monorepo** | Turbo | Build system orchestration |
| **Testing** | Vitest, Playwright, Jest | Unit, integration, E2E tests |
| **CI/CD** | GitHub Actions | Automated testing & releases |
| **Container** | Docker & Docker Compose | Local development environment |
| **Package Manager** | npm | Dependency management |

## Quick Start

### Prerequisites

Ensure you have the following installed:
- **Node.js 20.x or higher** - https://nodejs.org/
- **Go 1.22 or higher** - https://golang.org/
- **Docker & Docker Compose** - https://www.docker.com/
- **Git** - https://git-scm.com/

### Setup

One command to set up your entire development environment:

```bash
./scripts/setup.sh
```

This script will:
1. Verify all prerequisites are installed
2. Install npm dependencies
3. Start Docker services (PostgreSQL, Redis)
4. Wait for services to be healthy
5. Run database migrations
6. Seed the database with sample data
7. Build the Go agent for all platforms
8. Display next steps and demo credentials

### After Setup

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

**Demo Credentials:**
- Email: `admin@demo.dsuperops.local`
- Password: `Admin123!`

## Development Commands

### Common Commands

```bash
# Development
npm run dev              # Start dev server

# Building
npm run build           # Build all packages
npm run build:web       # Build web app only

# Testing
npm run test            # Run all tests
npm run test:unit       # Unit tests only
npm run test:integration # Integration tests
npm run test:e2e        # End-to-end tests
npm run test:watch      # Tests in watch mode

# Code Quality
npm run lint            # Lint all code
npm run typecheck       # Type checking
npm run format          # Format code with Prettier

# Database
npm run db:migrate      # Run migrations
npm run db:seed         # Seed database
npm run db:studio       # Open Prisma Studio
npm run db:reset        # Reset database (wipes data)

# Docker
docker-compose up -d    # Start services
docker-compose down     # Stop services
docker-compose logs     # View logs
```

### Package-Specific Commands

```bash
# Web package
cd packages/web
npm run dev             # Dev server
npm run build           # Production build
npm run start           # Production server

# API package
cd packages/api
npm run dev             # Dev server
npm run build           # Build for production

# Database package
cd packages/db
npm run migrate         # Run migrations
npm run seed            # Seed database
npm run studio          # Prisma Studio
```

## Project Structure

```
dSuperOps/
├── .github/
│   └── workflows/           # GitHub Actions CI/CD
│       ├── ci.yml          # Main CI pipeline
│       ├── e2e.yml         # E2E test workflow
│       └── release.yml     # Agent release workflow
├── scripts/
│   ├── setup.sh            # Initial setup script
│   ├── seed.sh             # Database seeding
│   ├── agent-build.sh      # Agent cross-compilation
│   └── ...
├── packages/
│   ├── web/                # Next.js web application
│   │   ├── app/            # App directory & pages
│   │   ├── components/     # React components
│   │   ├── lib/            # Utilities
│   │   └── public/         # Static assets
│   ├── api/                # tRPC API & backend logic
│   │   ├── routers/        # tRPC routers
│   │   ├── services/       # Business logic
│   │   └── middleware/     # Auth & utilities
│   ├── db/                 # Prisma & database
│   │   ├── prisma/         # Schema & migrations
│   │   └── seed.ts         # Seed script
│   ├── agent/              # Go agent
│   │   ├── main.go         # Agent entry point
│   │   ├── handlers/       # Command handlers
│   │   └── go.mod          # Go dependencies
│   └── shared/             # Shared types & utilities
│       └── types/          # TypeScript types
├── turbo.json              # Turbo configuration
├── package.json            # Root package.json
├── docker-compose.yml      # Dev environment
└── README.md               # This file
```

## Service URLs & Ports

| Service | URL | Port |
|---------|-----|------|
| Web Application | http://localhost:3000 | 3000 |
| API Server | http://localhost:3000/api | 3000 |
| API Documentation | http://localhost:3000/docs | 3000 |
| PostgreSQL | localhost | 5432 |
| Redis | localhost | 6379 |
| Prisma Studio | http://localhost:5555 | 5555 |

## API Documentation

The API is fully documented with OpenAPI/Swagger. After starting the dev server, visit:

```
http://localhost:3000/docs
```

## Testing

### Unit Tests

```bash
npm run test:unit
```

Tests are located in `__tests__` directories throughout the codebase using Vitest.

### Integration Tests

```bash
npm run test:integration
```

Requires PostgreSQL and Redis to be running (started via Docker Compose).

### E2E Tests

```bash
npm run test:e2e
```

Requires the dev server to be running. Uses Playwright for browser automation.

### Test Coverage

```bash
npm run test -- --coverage
```

## Database Migrations

### Create a New Migration

```bash
npx prisma migrate dev --name add_feature_name
```

### Apply Migrations

```bash
npm run db:migrate
```

### View Database

```bash
npm run db:studio
```

Opens Prisma Studio at http://localhost:5555

## Contributing

### Code Style

- **Linting**: ESLint configuration enforces code standards
- **Formatting**: Prettier formats all code
- **TypeScript**: Strict mode enabled for type safety

### Git Workflow

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Commit: `git commit -am 'Add your feature'`
4. Push: `git push origin feature/your-feature`
5. Create a Pull Request

### Pull Request Guidelines

- All CI checks must pass (lint, tests, build)
- Include tests for new functionality
- Update documentation if needed
- Squash commits before merging

## Deployment

### Building for Production

```bash
npm run build
npm run start
```

### Environment Variables

Create a `.env.local` file:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dsuperops

# Redis
REDIS_URL=redis://localhost:6379

# Auth
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3000

# Agent
AGENT_KEY=your-agent-key
```

### Docker

```bash
docker-compose -f docker-compose.yml up -d
```

## Troubleshooting

### Database Connection Issues

```bash
# Reset database
npm run db:reset

# Verify PostgreSQL is running
docker ps | grep postgres

# Check logs
docker-compose logs postgres
```

### Redis Connection Issues

```bash
# Verify Redis is running
docker ps | grep redis

# Test connection
redis-cli ping
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

## License

MIT License - see LICENSE file for details.

---

**For more information, visit:** https://dsuperops.dev

**Report Issues:** https://github.com/develeap/dsuperops/issues

**Discussions:** https://github.com/develeap/dsuperops/discussions

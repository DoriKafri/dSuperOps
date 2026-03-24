# Prisma Setup Guide for dSuperOps GraphQL API

This guide covers setting up Prisma ORM with the GraphQL API.

## Installation

```bash
npm install @prisma/client
npm install -D prisma
```

## Initialize Prisma

```bash
npx prisma init
```

## Configure Database

Update `.env` with your database URL:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/dSuperOps"
```

## Prisma Schema

Create `prisma/schema.prisma` with the following models:

```prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// Tenant & User Management
// ============================================================================

model Tenant {
  id        String   @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users     User[]
  clients   Client[]
  tickets   Ticket[]
  assets    Asset[]
  alerts    Alert[]
  contracts Contract[]
  policies  Policy[]
  scripts   Script[]
  runbooks  Runbook[]
  dashboards Dashboard[]
  documents Document[]
  projects  Project[]
  notifications Notification[]
  apiKeys   ApiKey[]

  @@index([createdAt])
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String // Hash in production
  firstName String
  lastName  String
  role      UserRole @default(CLIENT_USER)
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  clientId  String? // If user is from a client
  client    Client?  @relation(fields: [clientId], references: [id])
  isActive  Boolean  @default(true)
  lastLogin DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  ticketsAssigned Ticket[] @relation("AssignedTickets")
  ticketsRequested Ticket[] @relation("RequestedTickets")
  ticketNotes TicketNote[]
  timeEntries TimeEntry[]
  dashboards Dashboard[]
  projectTasks ProjectTask[]
  notifications Notification[]
  apiKeys   ApiKey[]
  activities Activity[]

  @@index([tenantId])
  @@index([email])
}

enum UserRole {
  ADMIN
  TECHNICIAN
  CLIENT_ADMIN
  CLIENT_USER
  VIEWER
}

// ============================================================================
// Client Management
// ============================================================================

model Client {
  id           String   @id @default(cuid())
  name         String
  industry     String?
  website      String?
  billingEmail String
  status       String   @default("ACTIVE")
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  users    User[]
  contacts Contact[]
  sites    Site[]
  tickets  Ticket[]
  assets   Asset[]
  contracts Contract[]
  documents Document[]
  projects Project[]

  @@index([tenantId])
  @@index([name])
  @@index([status])
}

model Contact {
  id        String   @id @default(cuid())
  firstName String
  lastName  String
  email     String
  phone     String?
  title     String?
  clientId  String
  client    Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  isPrimary Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([clientId])
  @@index([email])
}

model Site {
  id         String   @id @default(cuid())
  name       String
  address    String
  city       String
  state      String
  postalCode String
  country    String
  clientId   String
  client     Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  assets Asset[]

  @@index([clientId])
  @@index([city])
}

// ============================================================================
// Ticket Management
// ============================================================================

model Ticket {
  id               String   @id @default(cuid())
  title            String
  description      String   @db.Text
  status           TicketStatus @default(OPEN)
  priority         Priority @default(MEDIUM)
  clientId         String
  client           Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  assigneeId       String?
  assignee         User?    @relation("AssignedTickets", fields: [assigneeId], references: [id])
  requesterId      String
  requester        User     @relation("RequestedTickets", fields: [requesterId], references: [id])
  siteId           String?
  sLAPolicyId      String?
  estimatedResolution DateTime?
  resolvedAt       DateTime?
  tenantId         String
  tenant           Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  notes        TicketNote[]
  timeEntries  TimeEntry[]
  activities   Activity[]
  attachments  Attachment[]

  @@index([tenantId])
  @@index([clientId])
  @@index([status])
  @@index([priority])
  @@index([assigneeId])
  @@index([createdAt])
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  ON_HOLD
  RESOLVED
  CLOSED
  REOPENED
}

enum Priority {
  CRITICAL
  HIGH
  MEDIUM
  LOW
}

model TicketNote {
  id        String   @id @default(cuid())
  ticketId  String
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  content   String   @db.Text
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  isPublic  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  attachments Attachment[]

  @@index([ticketId])
  @@index([authorId])
}

model TimeEntry {
  id          String   @id @default(cuid())
  ticketId    String
  ticket      Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  duration    Int      // Minutes
  billable    Boolean  @default(true)
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([ticketId])
  @@index([userId])
}

model Activity {
  id        String   @id @default(cuid())
  ticketId  String
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  type      String
  description String @db.Text
  userId    String?
  user      User?    @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())

  @@index([ticketId])
}

model Attachment {
  id           String   @id @default(cuid())
  fileName     String
  fileSize     Int
  mimeType     String
  url          String
  ticketId     String?
  ticket       Ticket?  @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  ticketNoteId String?
  ticketNote   TicketNote? @relation(fields: [ticketNoteId], references: [id], onDelete: Cascade)
  createdAt    DateTime @default(now())

  @@index([ticketId])
  @@index([ticketNoteId])
}

// ============================================================================
// Asset Management
// ============================================================================

model Asset {
  id           String   @id @default(cuid())
  name         String
  type         AssetType
  status       AssetStatus @default(ACTIVE)
  serialNumber String?
  ipAddress    String?
  macAddress   String?
  osVersion    String?
  clientId     String
  client       Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  siteId       String?
  site         Site?    @relation(fields: [siteId], references: [id])
  lastHeartbeat DateTime?
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  software    AssetSoftware[]
  disks       Json?
  network     Json?
  alerts      Alert[]

  @@index([tenantId])
  @@index([clientId])
  @@index([status])
  @@index([ipAddress])
}

enum AssetType {
  SERVER
  WORKSTATION
  LAPTOP
  PRINTER
  NETWORK_DEVICE
  VIRTUAL_MACHINE
  STORAGE
  OTHER
}

enum AssetStatus {
  ACTIVE
  INACTIVE
  MAINTENANCE
  RETIRED
  DECOMMISSIONED
}

model AssetSoftware {
  id          String   @id @default(cuid())
  assetId     String
  asset       Asset    @relation(fields: [assetId], references: [id], onDelete: Cascade)
  name        String
  version     String
  publisher   String?
  installDate DateTime?
  createdAt   DateTime @default(now())

  @@index([assetId])
}

// ============================================================================
// Alerts
// ============================================================================

model Alert {
  id             String   @id @default(cuid())
  assetId        String
  asset          Asset    @relation(fields: [assetId], references: [id], onDelete: Cascade)
  severity       AlertSeverity
  status         AlertStatus @default(NEW)
  monitorType    MonitorType
  title          String
  message        String   @db.Text
  threshold      Float?
  currentValue   Float?
  acknowledgedAt DateTime?
  acknowledgedBy String?
  resolvedAt     DateTime?
  resolvedBy     String?
  suppressedAt   DateTime?
  suppressedUntil DateTime?
  tenantId       String
  tenant         Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@index([tenantId])
  @@index([assetId])
  @@index([status])
  @@index([severity])
  @@index([createdAt])
}

enum AlertSeverity {
  CRITICAL
  HIGH
  MEDIUM
  LOW
  INFO
}

enum AlertStatus {
  NEW
  ACKNOWLEDGED
  RESOLVED
  SUPPRESSED
}

enum MonitorType {
  CPU
  MEMORY
  DISK
  NETWORK
  PROCESS
  CUSTOM
}

// ============================================================================
// Contracts & Invoicing
// ============================================================================

model Contract {
  id           String   @id @default(cuid())
  contractNumber String @unique
  clientId     String
  client       Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  type         ContractType
  status       String   @default("ACTIVE")
  startDate    DateTime
  endDate      DateTime
  value        Float
  billingCycle BillingCycle
  description  String?
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  invoices Invoice[]

  @@index([tenantId])
  @@index([clientId])
  @@index([status])
}

enum ContractType {
  SUPPORT
  MAINTENANCE
  SERVICE_LEVEL
  MANAGED_SERVICES
}

enum BillingCycle {
  MONTHLY
  QUARTERLY
  ANNUAL
}

model Invoice {
  id            String   @id @default(cuid())
  invoiceNumber String   @unique
  contractId    String
  contract      Contract @relation(fields: [contractId], references: [id], onDelete: Cascade)
  status        InvoiceStatus @default(DRAFT)
  amount        Float
  dueDate       DateTime
  tenantId      String
  tenant        Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  lineItems InvoiceLineItem[]

  @@index([tenantId])
  @@index([contractId])
  @@index([status])
}

enum InvoiceStatus {
  DRAFT
  SENT
  PAID
  OVERDUE
  CANCELLED
}

model InvoiceLineItem {
  id          String   @id @default(cuid())
  invoiceId   String
  invoice     Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  description String
  quantity    Int
  unitPrice   Float
  total       Float
  createdAt   DateTime @default(now())

  @@index([invoiceId])
}

// ============================================================================
// Policies & Compliance
// ============================================================================

model Policy {
  id            String   @id @default(cuid())
  name          String
  type          PolicyType
  description   String?
  content       String   @db.Text
  isActive      Boolean  @default(true)
  tenantId      String
  tenant        Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([tenantId])
  @@index([type])
}

enum PolicyType {
  SECURITY
  MAINTENANCE
  BACKUP
  PATCH_MANAGEMENT
  COMPLIANCE
}

// ============================================================================
// Scripts & Automation
// ============================================================================

model Script {
  id          String   @id @default(cuid())
  name        String
  description String?
  language    ScriptLanguage
  content     String   @db.Text
  parameters  Json?
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  executions ScriptExecution[]

  @@index([tenantId])
}

enum ScriptLanguage {
  POWERSHELL
  BASH
  PYTHON
  VBS
}

model ScriptExecution {
  id          String   @id @default(cuid())
  scriptId    String
  script      Script   @relation(fields: [scriptId], references: [id], onDelete: Cascade)
  assetId     String
  asset       Asset    @relation(fields: [assetId], references: [id], onDelete: Cascade)
  status      String   @default("PENDING")
  startedAt   DateTime
  completedAt DateTime?
  output      String?  @db.Text
  error       String?  @db.Text
  exitCode    Int?
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())

  @@index([tenantId])
  @@index([scriptId])
  @@index([assetId])
}

// ============================================================================
// Runbooks & Automation
// ============================================================================

model Runbook {
  id          String   @id @default(cuid())
  name        String
  description String?
  trigger     RunbookTrigger
  steps       Json     @db.JsonB
  isActive    Boolean  @default(true)
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  executions RunbookExecution[]

  @@index([tenantId])
}

enum RunbookTrigger {
  MANUAL
  ALERT
  SCHEDULE
}

model RunbookExecution {
  id          String   @id @default(cuid())
  runbookId   String
  runbook     Runbook  @relation(fields: [runbookId], references: [id], onDelete: Cascade)
  status      String   @default("RUNNING")
  startedAt   DateTime
  completedAt DateTime?
  output      Json?    @db.JsonB
  error       String?  @db.Text
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())

  @@index([tenantId])
  @@index([runbookId])
}

// ============================================================================
// Dashboards & Reporting
// ============================================================================

model Dashboard {
  id        String   @id @default(cuid())
  name      String
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  isDefault Boolean  @default(false)
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  widgets Widget[]

  @@index([tenantId])
  @@index([userId])
}

model Widget {
  id          String   @id @default(cuid())
  dashboardId String
  dashboard   Dashboard @relation(fields: [dashboardId], references: [id], onDelete: Cascade)
  type        String
  title       String
  config      Json     @db.JsonB
  position    Int
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([dashboardId])
}

// ============================================================================
// Documentation & Knowledge Base
// ============================================================================

model Document {
  id        String   @id @default(cuid())
  title     String
  type      DocumentType
  content   String   @db.Text
  clientId  String?
  client    Client?  @relation(fields: [clientId], references: [id], onDelete: SetNull)
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([type])
}

enum DocumentType {
  POLICY
  PROCEDURE
  INCIDENT_REPORT
  AUDIT
  OTHER
}

// ============================================================================
// Projects
// ============================================================================

model Project {
  id          String   @id @default(cuid())
  name        String
  description String?
  clientId    String?
  client      Client?  @relation(fields: [clientId], references: [id], onDelete: SetNull)
  status      String   @default("ACTIVE")
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tasks ProjectTask[]

  @@index([tenantId])
  @@index([status])
}

model ProjectTask {
  id          String   @id @default(cuid())
  projectId   String
  project     Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  title       String
  description String?
  status      String   @default("PENDING")
  assigneeId  String?
  assignee    User?    @relation(fields: [assigneeId], references: [id])
  dueDate     DateTime?
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([tenantId])
  @@index([projectId])
  @@index([assigneeId])
}

// ============================================================================
// Notifications
// ============================================================================

model Notification {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  title     String
  message   String   @db.Text
  type      String
  read      Boolean  @default(false)
  actionUrl String?
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([userId])
  @@index([read])
}

// ============================================================================
// API Keys
// ============================================================================

model ApiKey {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  key       String   @unique
  name      String
  lastUsed  DateTime?
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@index([tenantId])
  @@index([userId])
}
```

## Migration

```bash
npx prisma migrate dev --name init
```

## Generate Prisma Client

```bash
npx prisma generate
```

## Seeding (Optional)

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Test Tenant',
    },
  });

  // Create admin user
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      password: 'password123', // Hash in production
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      tenantId: tenant.id,
    },
  });

  console.log('Seeding complete');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
```

Add to `package.json`:

```json
{
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

Run seed:

```bash
npx prisma db seed
```

## Useful Commands

```bash
# View schema
npx prisma studio

# Create migration
npx prisma migrate dev --name migration_name

# Reset database
npx prisma migrate reset

# Generate client
npx prisma generate

# Format schema
npx prisma format
```

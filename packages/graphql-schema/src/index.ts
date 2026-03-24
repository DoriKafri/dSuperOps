import { buildSchema } from "graphql";

const typeDefs = `
  # Scalars
  scalar DateTime
  scalar JSON
  scalar UUID

  # Enums
  enum UserRole {
    ADMIN
    MANAGER
    TECHNICIAN
    CLIENT
    VIEWER
  }

  enum TicketStatus {
    NEW
    OPEN
    IN_PROGRESS
    WAITING
    ON_HOLD
    RESOLVED
    CLOSED
    MERGED
  }

  enum TicketPriority {
    LOW
    MEDIUM
    HIGH
    CRITICAL
  }

  enum ClientStatus {
    ACTIVE
    INACTIVE
    SUSPENDED
    PROSPECT
  }

  enum AssetStatus {
    ONLINE
    OFFLINE
    IDLE
    MAINTENANCE
  }

  enum AssetType {
    SERVER
    WORKSTATION
    LAPTOP
    PRINTER
    NETWORK_DEVICE
    MOBILE
    OTHER
  }

  enum AlertSeverity {
    INFO
    WARNING
    CRITICAL
  }

  enum AlertStatus {
    ACTIVE
    ACKNOWLEDGED
    RESOLVED
    ESCALATED
  }

  enum SupportLevel {
    BASIC
    STANDARD
    PREMIUM
    ENTERPRISE
  }

  enum NotificationChannel {
    EMAIL
    SLACK
    WEBHOOK
    SMS
    IN_APP
  }

  # Types
  type User {
    id: UUID!
    email: String!
    firstName: String!
    lastName: String!
    role: UserRole!
    department: String!
    phone: String
    avatar: String
    isActive: Boolean!
    lastLogin: DateTime
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Client {
    id: UUID!
    name: String!
    industry: String!
    website: String
    phone: String!
    email: String!
    billingEmail: String
    timezone: String!
    status: ClientStatus!
    contacts: [ClientContact!]!
    contracts: [Contract!]!
    assets: [Asset!]!
    tickets: [Ticket!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type ClientContact {
    id: UUID!
    clientId: UUID!
    name: String!
    title: String!
    email: String!
    phone: String!
    isPrimary: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Ticket {
    id: UUID!
    ticketNumber: String!
    client: Client!
    title: String!
    description: String!
    status: TicketStatus!
    priority: TicketPriority!
    assignedTo: User
    createdBy: User!
    createdAt: DateTime!
    updatedAt: DateTime!
    closedAt: DateTime
    dueDate: DateTime
    slaDueDate: DateTime
    slaBreached: Boolean!
    relatedTickets: [Ticket!]
    tags: [String!]!
    attachments: [Attachment!]!
    activities: [Activity!]!
  }

  type Asset {
    id: UUID!
    client: Client!
    name: String!
    type: AssetType!
    serial: String
    model: String
    macAddress: String
    ipAddress: String
    status: AssetStatus!
    lastSeen: DateTime!
    agentVersion: String
    os: String
    osVersion: String
    cpu: String
    memory: Int
    disk: Int
    customFields: JSON
    createdAt: DateTime!
    updatedAt: DateTime!
    telemetry: Telemetry
    alerts: [Alert!]!
  }

  type Telemetry {
    id: UUID!
    asset: Asset!
    cpuUsage: Float!
    memoryUsage: Float!
    diskUsage: Float!
    temperature: Float
    diskReadMBps: Float
    diskWriteMBps: Float
    networkInMbps: Float
    networkOutMbps: Float
    processCount: Int
    timestamp: DateTime!
  }

  type Alert {
    id: UUID!
    asset: Asset!
    client: Client!
    title: String!
    description: String!
    severity: AlertSeverity!
    status: AlertStatus!
    threshold: Float
    currentValue: Float
    createdAt: DateTime!
    updatedAt: DateTime!
    resolvedAt: DateTime
    acknowledgedAt: DateTime
    acknowledgedBy: User
    ticket: Ticket
    autoCreatedTicket: Boolean!
    cooloffUntil: DateTime
    metadata: JSON
  }

  type Contract {
    id: UUID!
    client: Client!
    name: String!
    description: String
    status: String!
    type: String!
    startDate: DateTime!
    endDate: DateTime!
    value: Float!
    billingCycle: String!
    supportLevel: SupportLevel!
    sla: SLA
    terms: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type SLA {
    id: UUID!
    contract: Contract!
    responseTimeMinutes: Int!
    resolutionTimeMinutes: Int!
    businessHoursOnly: Boolean!
    escalationPolicy: JSON
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Activity {
    id: UUID!
    ticket: Ticket!
    user: User!
    type: String!
    title: String!
    description: String
    changes: JSON
    createdAt: DateTime!
  }

  type Attachment {
    id: UUID!
    ticket: Ticket
    fileName: String!
    fileSize: Int!
    mimeType: String!
    url: String!
    uploadedBy: User!
    createdAt: DateTime!
  }

  type Runbook {
    id: UUID!
    name: String!
    description: String!
    status: String!
    steps: [RunbookStep!]!
    tags: [String!]!
    createdAt: DateTime!
    updatedAt: DateTime!
    createdBy: User!
  }

  type RunbookStep {
    id: UUID!
    order: Int!
    type: String!
    title: String!
    description: String
    action: String
    condition: String
    approvalRequired: Boolean
    timeout: Int
  }

  type RunbookExecution {
    id: UUID!
    runbook: Runbook!
    triggeredBy: User!
    status: String!
    currentStep: Int!
    startedAt: DateTime!
    completedAt: DateTime
    logs: [ExecutionLog!]!
  }

  type ExecutionLog {
    timestamp: DateTime!
    step: Int!
    message: String!
    level: String!
  }

  type NotificationPreference {
    id: UUID!
    user: User!
    channel: NotificationChannel!
    enabled: Boolean!
    destination: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type PaginatedTickets {
    data: [Ticket!]!
    total: Int!
    skip: Int!
    take: Int!
    hasMore: Boolean!
  }

  type PaginatedAssets {
    data: [Asset!]!
    total: Int!
    skip: Int!
    take: Int!
    hasMore: Boolean!
  }

  type PaginatedAlerts {
    data: [Alert!]!
    total: Int!
    skip: Int!
    take: Int!
    hasMore: Boolean!
  }

  type PaginatedClients {
    data: [Client!]!
    total: Int!
    skip: Int!
    take: Int!
    hasMore: Boolean!
  }

  # Queries
  type Query {
    # User queries
    me: User
    user(id: UUID!): User
    users(skip: Int, take: Int): [User!]!

    # Client queries
    client(id: UUID!): Client
    clients(status: ClientStatus, skip: Int, take: Int): PaginatedClients!

    # Ticket queries
    ticket(id: UUID!): Ticket
    tickets(clientId: UUID, status: TicketStatus, priority: TicketPriority, skip: Int, take: Int): PaginatedTickets!
    ticketsByAssignee(userId: UUID!): [Ticket!]!

    # Asset queries
    asset(id: UUID!): Asset
    assets(clientId: UUID, type: AssetType, status: AssetStatus, skip: Int, take: Int): PaginatedAssets!
    assetsByClient(clientId: UUID!): [Asset!]!

    # Alert queries
    alert(id: UUID!): Alert
    alerts(clientId: UUID, severity: AlertSeverity, status: AlertStatus, skip: Int, take: Int): PaginatedAlerts!
    activeAlerts: [Alert!]!

    # Contract queries
    contract(id: UUID!): Contract
    contracts(clientId: UUID, skip: Int, take: Int): [Contract!]!

    # Runbook queries
    runbook(id: UUID!): Runbook
    runbooks(status: String, skip: Int, take: Int): [Runbook!]!
    runbookExecution(id: UUID!): RunbookExecution
  }

  # Mutations
  type Mutation {
    # Auth mutations
    login(email: String!, password: String!): AuthPayload!
    logout: Boolean!
    refreshToken: AuthPayload!

    # User mutations
    createUser(email: String!, firstName: String!, lastName: String!, role: UserRole!): User!
    updateUser(id: UUID!, firstName: String, lastName: String, department: String, phone: String): User!
    deleteUser(id: UUID!): Boolean!

    # Client mutations
    createClient(name: String!, industry: String!, phone: String!, email: String!, timezone: String!): Client!
    updateClient(id: UUID!, name: String, status: ClientStatus): Client!
    deleteClient(id: UUID!): Boolean!

    # Ticket mutations
    createTicket(clientId: UUID!, title: String!, description: String!, priority: TicketPriority!): Ticket!
    updateTicket(id: UUID!, title: String, description: String, status: TicketStatus, priority: TicketPriority, assignedToId: UUID): Ticket!
    assignTicket(id: UUID!, userId: UUID!): Ticket!
    closeTicket(id: UUID!): Ticket!
    mergeTickets(sourceId: UUID!, targetId: UUID!): Ticket!
    addTicketComment(id: UUID!, message: String!): Activity!

    # Asset mutations
    registerAsset(clientId: UUID!, name: String!, type: AssetType!): Asset!
    updateAsset(id: UUID!, name: String, ipAddress: String, status: AssetStatus): Asset!
    reportTelemetry(assetId: UUID!, cpuUsage: Float!, memoryUsage: Float!, diskUsage: Float!): Telemetry!

    # Alert mutations
    acknowledgeAlert(id: UUID!): Alert!
    resolveAlert(id: UUID!): Alert!
    escalateAlert(id: UUID!): Alert!

    # Runbook mutations
    createRunbook(name: String!, description: String!, steps: [JSON!]!): Runbook!
    executeRunbook(id: UUID!): RunbookExecution!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  # Subscriptions
  type Subscription {
    ticketUpdated: Ticket!
    alertCreated: Alert!
    assetStatusChanged: Asset!
  }
`;

export const schema = buildSchema(typeDefs);

export default schema;

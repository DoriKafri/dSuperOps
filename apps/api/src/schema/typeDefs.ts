import gql from 'graphql-tag';

export const typeDefs = gql`
  scalar DateTime
  scalar JSON

  # Enums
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

  enum PolicyType {
    SECURITY
    MAINTENANCE
    BACKUP
    PATCH_MANAGEMENT
    COMPLIANCE
  }

  enum ScriptLanguage {
    POWERSHELL
    BASH
    PYTHON
    VBS
  }

  enum PatchStatus {
    AVAILABLE
    APPROVED
    DEPLOYED
    FAILED
  }

  enum RunbookTrigger {
    MANUAL
    ALERT
    SCHEDULE
  }

  enum InvoiceStatus {
    DRAFT
    SENT
    PAID
    OVERDUE
    CANCELLED
  }

  enum DocumentType {
    POLICY
    PROCEDURE
    INCIDENT_REPORT
    AUDIT
    OTHER
  }

  enum UserRole {
    ADMIN
    TECHNICIAN
    CLIENT_ADMIN
    CLIENT_USER
    VIEWER
  }

  # Core Types
  type User {
    id: String!
    email: String!
    firstName: String!
    lastName: String!
    role: UserRole!
    tenantId: String!
    clientId: String
    isActive: Boolean!
    lastLogin: DateTime
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Client {
    id: String!
    name: String!
    industry: String
    website: String
    billingEmail: String!
    status: String!
    tenantId: String!
    contacts: [Contact!]!
    sites: [Site!]!
    contracts: [Contract!]!
    assets: [Asset!]!
    tickets: [Ticket!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Contact {
    id: String!
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    title: String
    clientId: String!
    client: Client!
    isPrimary: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Site {
    id: String!
    name: String!
    address: String!
    city: String!
    state: String!
    postalCode: String!
    country: String!
    clientId: String!
    client: Client!
    assets: [Asset!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Ticket {
    id: String!
    title: String!
    description: String!
    status: TicketStatus!
    priority: Priority!
    clientId: String!
    client: Client!
    assigneeId: String
    assignee: User
    requesterId: String!
    requester: User!
    siteId: String
    sLAPolicyId: String
    notes: [TicketNote!]!
    timeEntries: [TimeEntry!]!
    activities: [Activity!]!
    attachments: [Attachment!]!
    estimatedResolution: DateTime
    resolvedAt: DateTime
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type TicketNote {
    id: String!
    ticketId: String!
    ticket: Ticket!
    content: String!
    authorId: String!
    author: User!
    isPublic: Boolean!
    attachments: [Attachment!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type TimeEntry {
    id: String!
    ticketId: String!
    ticket: Ticket!
    userId: String!
    user: User!
    duration: Int!
    billable: Boolean!
    description: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Activity {
    id: String!
    ticketId: String!
    ticket: Ticket!
    type: String!
    description: String!
    userId: String
    user: User
    createdAt: DateTime!
  }

  type Attachment {
    id: String!
    fileName: String!
    fileSize: Int!
    mimeType: String!
    url: String!
    ticketId: String
    ticketNoteId: String
    createdAt: DateTime!
  }

  type Contract {
    id: String!
    contractNumber: String!
    clientId: String!
    client: Client!
    type: ContractType!
    status: String!
    startDate: DateTime!
    endDate: DateTime!
    value: Float!
    billingCycle: BillingCycle!
    description: String
    invoices: [Invoice!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Invoice {
    id: String!
    invoiceNumber: String!
    contractId: String!
    contract: Contract!
    status: InvoiceStatus!
    amount: Float!
    dueDate: DateTime!
    lineItems: [InvoiceLineItem!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type InvoiceLineItem {
    id: String!
    invoiceId: String!
    invoice: Invoice!
    description: String!
    quantity: Int!
    unitPrice: Float!
    total: Float!
  }

  type SLAPolicy {
    id: String!
    name: String!
    description: String
    responseTime: Int!
    resolutionTime: Int!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Asset {
    id: String!
    name: String!
    type: AssetType!
    status: AssetStatus!
    serialNumber: String
    ipAddress: String
    macAddress: String
    osVersion: String
    clientId: String!
    client: Client!
    siteId: String
    site: Site
    lastHeartbeat: DateTime
    software: [AssetSoftware!]!
    disks: [JSON!]!
    network: JSON
    alerts: [Alert!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type AssetSoftware {
    id: String!
    assetId: String!
    asset: Asset!
    name: String!
    version: String!
    publisher: String
    installDate: DateTime
    createdAt: DateTime!
  }

  type Alert {
    id: String!
    assetId: String!
    asset: Asset!
    severity: AlertSeverity!
    status: AlertStatus!
    monitorType: MonitorType!
    title: String!
    message: String!
    threshold: Float
    currentValue: Float
    acknowledgedAt: DateTime
    acknowledgedBy: String
    resolvedAt: DateTime
    resolvedBy: String
    suppressedAt: DateTime
    suppressedUntil: DateTime
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Policy {
    id: String!
    name: String!
    type: PolicyType!
    description: String
    content: String!
    isActive: Boolean!
    assignedAssets: [Asset!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Script {
    id: String!
    name: String!
    description: String
    language: ScriptLanguage!
    content: String!
    parameters: JSON
    executions: [ScriptExecution!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type ScriptExecution {
    id: String!
    scriptId: String!
    script: Script!
    assetId: String!
    asset: Asset!
    status: String!
    startedAt: DateTime!
    completedAt: DateTime
    output: String
    error: String
    exitCode: Int
    tenantId: String!
    createdAt: DateTime!
  }

  type Patch {
    id: String!
    assetId: String!
    asset: Asset!
    name: String!
    version: String!
    severity: AlertSeverity!
    releaseDate: DateTime!
    status: PatchStatus!
    deployedAt: DateTime
    tenantId: String!
    createdAt: DateTime!
  }

  type Runbook {
    id: String!
    name: String!
    description: String
    trigger: RunbookTrigger!
    steps: [JSON!]!
    isActive: Boolean!
    executions: [RunbookExecution!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type RunbookExecution {
    id: String!
    runbookId: String!
    runbook: Runbook!
    status: String!
    startedAt: DateTime!
    completedAt: DateTime
    output: JSON
    error: String
    tenantId: String!
    createdAt: DateTime!
  }

  type Dashboard {
    id: String!
    name: String!
    userId: String!
    user: User!
    widgets: [Widget!]!
    isDefault: Boolean!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Widget {
    id: String!
    dashboardId: String!
    dashboard: Dashboard!
    type: String!
    title: String!
    config: JSON!
    position: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Document {
    id: String!
    title: String!
    type: DocumentType!
    content: String!
    clientId: String
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Project {
    id: String!
    name: String!
    description: String
    clientId: String
    status: String!
    tasks: [ProjectTask!]!
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type ProjectTask {
    id: String!
    projectId: String!
    project: Project!
    title: String!
    description: String
    status: String!
    assigneeId: String
    assignee: User
    dueDate: DateTime
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Notification {
    id: String!
    userId: String!
    user: User!
    title: String!
    message: String!
    type: String!
    read: Boolean!
    actionUrl: String
    tenantId: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type AuthToken {
    accessToken: String!
    refreshToken: String!
    expiresIn: Int!
  }

  type ApiKey {
    id: String!
    key: String!
    name: String!
    lastUsed: DateTime
    createdAt: DateTime!
  }

  # Connection Types for Pagination
  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    startCursor: String
    endCursor: String
  }

  type TicketEdge {
    node: Ticket!
    cursor: String!
  }

  type TicketConnection {
    edges: [TicketEdge!]!
    nodes: [Ticket!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type ClientEdge {
    node: Client!
    cursor: String!
  }

  type ClientConnection {
    edges: [ClientEdge!]!
    nodes: [Client!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type AssetEdge {
    node: Asset!
    cursor: String!
  }

  type AssetConnection {
    edges: [AssetEdge!]!
    nodes: [Asset!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type AlertEdge {
    node: Alert!
    cursor: String!
  }

  type AlertConnection {
    edges: [AlertEdge!]!
    nodes: [Alert!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  # Input Types
  input PaginationInput {
    first: Int
    after: String
    last: Int
    before: String
  }

  input DateRange {
    start: DateTime!
    end: DateTime!
  }

  input ClientFilter {
    name: String
    industry: String
    status: String
  }

  input TicketFilter {
    status: TicketStatus
    priority: Priority
    clientId: String
    assigneeId: String
    createdAfter: DateTime
    createdBefore: DateTime
  }

  input AssetFilter {
    type: AssetType
    status: AssetStatus
    clientId: String
    siteId: String
  }

  input AlertFilter {
    severity: AlertSeverity
    status: AlertStatus
    assetId: String
    createdAfter: DateTime
  }

  input MaintenanceWindow {
    startTime: DateTime!
    endTime: DateTime!
  }

  input CreateClientInput {
    name: String!
    industry: String
    website: String
    billingEmail: String!
  }

  input UpdateClientInput {
    name: String
    industry: String
    website: String
    billingEmail: String
  }

  input CreateTicketInput {
    title: String!
    description: String!
    clientId: String!
    priority: Priority!
    assigneeId: String
    siteId: String
    sLAPolicyId: String
  }

  input UpdateTicketInput {
    title: String
    description: String
    status: TicketStatus
    priority: Priority
    assigneeId: String
  }

  input TimeEntryInput {
    ticketId: String!
    duration: Int!
    billable: Boolean!
    description: String
  }

  input CreateContractInput {
    contractNumber: String!
    clientId: String!
    type: ContractType!
    startDate: DateTime!
    endDate: DateTime!
    value: Float!
    billingCycle: BillingCycle!
    description: String
  }

  input CreatePolicyInput {
    name: String!
    type: PolicyType!
    description: String
    content: String!
  }

  input CreateScriptInput {
    name: String!
    description: String
    language: ScriptLanguage!
    content: String!
    parameters: JSON
  }

  input CreateRunbookInput {
    name: String!
    description: String
    trigger: RunbookTrigger!
    steps: [JSON!]!
  }

  input RegisterAssetInput {
    name: String!
    type: AssetType!
    serialNumber: String
    ipAddress: String
    macAddress: String
    osVersion: String
    clientId: String!
    siteId: String
  }

  input SignupInput {
    email: String!
    password: String!
    firstName: String!
    lastName: String!
    companyName: String!
  }

  # Queries
  type Query {
    # Auth
    me: User!

    # Clients
    clients(pagination: PaginationInput, filter: ClientFilter): ClientConnection!
    client(id: String!): Client

    # Tickets
    tickets(pagination: PaginationInput, filter: TicketFilter): TicketConnection!
    ticket(id: String!): Ticket
    ticketsByStatus(status: TicketStatus!, pagination: PaginationInput): TicketConnection!

    # Assets
    assets(pagination: PaginationInput, filter: AssetFilter): AssetConnection!
    asset(id: String!): Asset
    assetsByClient(clientId: String!, pagination: PaginationInput): AssetConnection!

    # Alerts
    alerts(pagination: PaginationInput, filter: AlertFilter): AlertConnection!
    activeAlerts: [Alert!]!

    # Contracts
    contracts(pagination: PaginationInput): [Contract!]!
    contract(id: String!): Contract

    # Policies
    policies(pagination: PaginationInput): [Policy!]!
    policy(id: String!): Policy

    # Dashboard
    dashboardWidgets(dashboardId: String!): [Widget!]!
    reportData(dateRange: DateRange!): JSON!

    # Scripts
    scripts(pagination: PaginationInput): [Script!]!
    scriptExecutionHistory(scriptId: String!, pagination: PaginationInput): [ScriptExecution!]!

    # Runbooks
    runbooks(pagination: PaginationInput): [Runbook!]!
    runbookExecutions(runbookId: String!, pagination: PaginationInput): [RunbookExecution!]!
  }

  # Mutations
  type Mutation {
    # Auth
    login(email: String!, password: String!): AuthToken!
    signup(input: SignupInput!): AuthToken!
    refreshToken(refreshToken: String!): AuthToken!
    generateApiToken(name: String!): ApiKey!
    revokeApiToken(id: String!): Boolean!

    # Clients
    createClient(input: CreateClientInput!): Client!
    updateClient(id: String!, input: UpdateClientInput!): Client!
    deleteClient(id: String!): Boolean!

    # Tickets
    createTicket(input: CreateTicketInput!): Ticket!
    updateTicket(id: String!, input: UpdateTicketInput!): Ticket!
    assignTicket(ticketId: String!, userId: String!): Ticket!
    addTicketNote(ticketId: String!, content: String!, isPublic: Boolean!): TicketNote!
    mergeTickets(sourceId: String!, targetId: String!): Ticket!
    addTimeEntry(input: TimeEntryInput!): TimeEntry!

    # Assets
    registerAsset(input: RegisterAssetInput!): Asset!
    updateAsset(id: String!, input: JSON!): Asset!
    retireAsset(id: String!): Asset!

    # Alerts
    acknowledgeAlert(id: String!): Alert!
    resolveAlert(id: String!): Alert!
    suppressAlert(id: String!, until: DateTime!): Alert!

    # Contracts
    createContract(input: CreateContractInput!): Contract!
    generateInvoice(contractId: String!): Invoice!

    # Policies
    createPolicy(input: CreatePolicyInput!): Policy!
    assignPolicy(policyId: String!, assetId: String!): Policy!

    # Scripts
    createScript(input: CreateScriptInput!): Script!
    executeScript(scriptId: String!, assetId: String!): ScriptExecution!

    # Runbooks
    createRunbook(input: CreateRunbookInput!): Runbook!
    executeRunbook(runbookId: String!): RunbookExecution!

    # Patches
    scanPatches(assetId: String!): [Patch!]!
    approvePatches(patchIds: [String!]!): [Patch!]!
    deployPatches(patchIds: [String!]!): [Patch!]!
  }

  # Subscriptions
  type Subscription {
    alertCreated: Alert!
    ticketUpdated(ticketId: String!): Ticket!
    agentHeartbeat: JSON!
    scriptOutput(executionId: String!): String!
    patchDeployProgress: JSON!
  }
`;

// User and Auth Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  department: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  TECHNICIAN = "TECHNICIAN",
  CLIENT = "CLIENT",
  VIEWER = "VIEWER"
}

export interface AuthToken {
  userId: string;
  role: UserRole;
  email: string;
  iat: number;
  exp: number;
}

// Client Types
export interface Client {
  id: string;
  name: string;
  industry: string;
  website?: string;
  phone: string;
  email: string;
  billingEmail?: string;
  timezone: string;
  status: ClientStatus;
  contacts: ClientContact[];
  contracts: Contract[];
  assets: Asset[];
  tickets: Ticket[];
  createdAt: Date;
  updatedAt: Date;
}

export enum ClientStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
  PROSPECT = "PROSPECT"
}

export interface ClientContact {
  id: string;
  clientId: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Ticket Types
export interface Ticket {
  id: string;
  ticketNumber: string;
  clientId: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedToId?: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  closedAt?: Date;
  dueDate?: Date;
  slaDueDate?: Date;
  slaBreached: boolean;
  relatedTickets?: string[];
  tags: string[];
  attachments?: Attachment[];
  activities: Activity[];
}

export enum TicketStatus {
  NEW = "NEW",
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  WAITING = "WAITING",
  ON_HOLD = "ON_HOLD",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
  MERGED = "MERGED"
}

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL"
}

// Asset Types
export interface Asset {
  id: string;
  clientId: string;
  name: string;
  type: AssetType;
  serial?: string;
  model?: string;
  macAddress?: string;
  ipAddress?: string;
  status: AssetStatus;
  lastSeen: Date;
  agentVersion?: string;
  os?: string;
  osVersion?: string;
  cpu?: string;
  memory?: number;
  disk?: number;
  customFields?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  telemetry?: Telemetry;
  alerts?: Alert[];
}

export enum AssetType {
  SERVER = "SERVER",
  WORKSTATION = "WORKSTATION",
  LAPTOP = "LAPTOP",
  PRINTER = "PRINTER",
  NETWORK_DEVICE = "NETWORK_DEVICE",
  MOBILE = "MOBILE",
  OTHER = "OTHER"
}

export enum AssetStatus {
  ONLINE = "ONLINE",
  OFFLINE = "OFFLINE",
  IDLE = "IDLE",
  MAINTENANCE = "MAINTENANCE"
}

// Telemetry Types
export interface Telemetry {
  id: string;
  assetId: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  temperature?: number;
  diskReadMBps?: number;
  diskWriteMBps?: number;
  networkInMbps?: number;
  networkOutMbps?: number;
  processCount?: number;
  timestamp: Date;
}

// Alert Types
export interface Alert {
  id: string;
  assetId: string;
  clientId: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  threshold?: number;
  currentValue?: number;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  ticketId?: string;
  autoCreatedTicket: boolean;
  cooloffUntil?: Date;
  metadata?: Record<string, any>;
}

export enum AlertSeverity {
  INFO = "INFO",
  WARNING = "WARNING",
  CRITICAL = "CRITICAL"
}

export enum AlertStatus {
  ACTIVE = "ACTIVE",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  RESOLVED = "RESOLVED",
  ESCALATED = "ESCALATED"
}

// Contract Types
export interface Contract {
  id: string;
  clientId: string;
  name: string;
  description?: string;
  status: ContractStatus;
  type: ContractType;
  startDate: Date;
  endDate: Date;
  value: number;
  billingCycle: BillingCycle;
  supportLevel: SupportLevel;
  sla?: SLA;
  terms?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum ContractStatus {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  EXPIRED = "EXPIRED",
  TERMINATED = "TERMINATED"
}

export enum ContractType {
  MANAGED_SERVICES = "MANAGED_SERVICES",
  BREAK_FIX = "BREAK_FIX",
  SOFTWARE_LICENSE = "SOFTWARE_LICENSE",
  SUPPORT = "SUPPORT",
  CUSTOM = "CUSTOM"
}

export enum BillingCycle {
  MONTHLY = "MONTHLY",
  QUARTERLY = "QUARTERLY",
  ANNUAL = "ANNUAL"
}

export enum SupportLevel {
  BASIC = "BASIC",
  STANDARD = "STANDARD",
  PREMIUM = "PREMIUM",
  ENTERPRISE = "ENTERPRISE"
}

// SLA Types
export interface SLA {
  id: string;
  contractId: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  businessHoursOnly: boolean;
  escalationPolicy?: EscalationPolicy;
  createdAt: Date;
  updatedAt: Date;
}

export interface EscalationPolicy {
  level1: {
    afterMinutes: number;
    assignTo?: string;
    notifyUsers?: string[];
  };
  level2?: {
    afterMinutes: number;
    assignTo?: string;
    notifyUsers?: string[];
  };
  level3?: {
    afterMinutes: number;
    assignTo?: string;
    notifyUsers?: string[];
  };
}

// Activity Types
export interface Activity {
  id: string;
  ticketId: string;
  userId: string;
  type: ActivityType;
  title: string;
  description?: string;
  changes?: Record<string, any>;
  createdAt: Date;
}

export enum ActivityType {
  CREATED = "CREATED",
  COMMENTED = "COMMENTED",
  ASSIGNED = "ASSIGNED",
  STATUS_CHANGED = "STATUS_CHANGED",
  PRIORITY_CHANGED = "PRIORITY_CHANGED",
  MERGED = "MERGED",
  ATTACHMENT_ADDED = "ATTACHMENT_ADDED",
  CUSTOM_FIELD_CHANGED = "CUSTOM_FIELD_CHANGED"
}

// Attachment Types
export interface Attachment {
  id: string;
  ticketId?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
  uploadedById: string;
  createdAt: Date;
}

// RMM Agent Types
export interface Agent {
  id: string;
  assetId: string;
  clientId: string;
  version: string;
  status: AgentStatus;
  lastHeartbeat: Date;
  registeredAt: Date;
  updatedAt: Date;
}

export enum AgentStatus {
  REGISTERED = "REGISTERED",
  ONLINE = "ONLINE",
  OFFLINE = "OFFLINE",
  UNINSTALLED = "UNINSTALLED"
}

// Patch Management Types
export interface PatchPolicy {
  id: string;
  clientId: string;
  name: string;
  description?: string;
  operatingSystem: string;
  autoApprove: boolean;
  deploymentSchedule?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PatchDeployment {
  id: string;
  policyId: string;
  assetId: string;
  status: DeploymentStatus;
  patchCount: number;
  completedAt?: Date;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum DeploymentStatus {
  PENDING = "PENDING",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  ROLLBACK = "ROLLBACK"
}

// Notification Types
export interface NotificationPreference {
  id: string;
  userId: string;
  channel: NotificationChannel;
  enabled: boolean;
  destination: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum NotificationChannel {
  EMAIL = "EMAIL",
  SLACK = "SLACK",
  WEBHOOK = "WEBHOOK",
  SMS = "SMS",
  IN_APP = "IN_APP"
}

export interface NotificationPayload {
  userId: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  destination?: string;
  metadata?: Record<string, any>;
  actionUrl?: string;
}

// Runbook Types
export interface Runbook {
  id: string;
  name: string;
  description: string;
  status: RunbookStatus;
  steps: RunbookStep[];
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export enum RunbookStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
  DEPRECATED = "DEPRECATED"
}

export interface RunbookStep {
  id: string;
  order: number;
  type: RunbookStepType;
  title: string;
  description?: string;
  action?: string;
  condition?: string;
  approvalRequired?: boolean;
  timeout?: number;
}

export enum RunbookStepType {
  ACTION = "ACTION",
  APPROVAL = "APPROVAL",
  CONDITION = "CONDITION",
  NOTIFICATION = "NOTIFICATION",
  SCRIPT = "SCRIPT",
  MANUAL = "MANUAL"
}

export interface RunbookExecution {
  id: string;
  runbookId: string;
  triggeredBy: string;
  status: ExecutionStatus;
  currentStep: number;
  startedAt: Date;
  completedAt?: Date;
  logs: ExecutionLog[];
}

export enum ExecutionStatus {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  PAUSED = "PAUSED",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  ROLLED_BACK = "ROLLED_BACK"
}

export interface ExecutionLog {
  timestamp: Date;
  step: number;
  message: string;
  level: "INFO" | "WARN" | "ERROR";
}

// Pagination Types
export interface PaginationParams {
  skip?: number;
  take?: number;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  skip: number;
  take: number;
  hasMore: boolean;
}

// Error Types
export interface ErrorResponse {
  code: string;
  message: string;
  details?: Record<string, any>;
}

export class AppError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

import {
  UserRole,
  TicketStatus,
  TicketPriority,
  ClientStatus,
  AssetStatus,
  AssetType,
  AlertSeverity,
  AlertStatus,
  ContractStatus,
  ContractType,
  BillingCycle,
  SupportLevel,
  ActivityType,
  AgentStatus,
  DeploymentStatus,
  NotificationChannel,
  RunbookStatus,
  ExecutionStatus
} from "./types";

// User Role Permissions
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  [UserRole.ADMIN]: [
    "users:read",
    "users:create",
    "users:update",
    "users:delete",
    "clients:read",
    "clients:create",
    "clients:update",
    "clients:delete",
    "tickets:read",
    "tickets:create",
    "tickets:update",
    "tickets:delete",
    "assets:read",
    "assets:create",
    "assets:update",
    "assets:delete",
    "alerts:read",
    "alerts:acknowledge",
    "alerts:escalate",
    "contracts:read",
    "contracts:create",
    "contracts:update",
    "contracts:delete",
    "runbooks:read",
    "runbooks:create",
    "runbooks:update",
    "runbooks:delete",
    "reports:read",
    "settings:manage"
  ],
  [UserRole.MANAGER]: [
    "clients:read",
    "clients:update",
    "tickets:read",
    "tickets:create",
    "tickets:update",
    "tickets:assign",
    "assets:read",
    "alerts:read",
    "alerts:acknowledge",
    "contracts:read",
    "runbooks:read",
    "reports:read"
  ],
  [UserRole.TECHNICIAN]: [
    "tickets:read",
    "tickets:update",
    "assets:read",
    "assets:update",
    "alerts:read",
    "alerts:acknowledge",
    "runbooks:read",
    "runbooks:execute"
  ],
  [UserRole.CLIENT]: [
    "tickets:read",
    "tickets:create",
    "assets:read",
    "reports:read"
  ],
  [UserRole.VIEWER]: [
    "tickets:read",
    "assets:read",
    "reports:read"
  ]
};

// Ticket Status Workflow
export const TICKET_STATUS_WORKFLOW: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.NEW]: [TicketStatus.OPEN, TicketStatus.CLOSED],
  [TicketStatus.OPEN]: [TicketStatus.IN_PROGRESS, TicketStatus.WAITING, TicketStatus.CLOSED],
  [TicketStatus.IN_PROGRESS]: [TicketStatus.WAITING, TicketStatus.RESOLVED, TicketStatus.OPEN],
  [TicketStatus.WAITING]: [TicketStatus.IN_PROGRESS, TicketStatus.OPEN, TicketStatus.RESOLVED],
  [TicketStatus.ON_HOLD]: [TicketStatus.OPEN, TicketStatus.CLOSED],
  [TicketStatus.RESOLVED]: [TicketStatus.CLOSED, TicketStatus.OPEN],
  [TicketStatus.CLOSED]: [TicketStatus.OPEN],
  [TicketStatus.MERGED]: []
};

// Priority-based SLA Multipliers (hours)
export const PRIORITY_SLA_MULTIPLIERS: Record<TicketPriority, number> = {
  [TicketPriority.LOW]: 48,
  [TicketPriority.MEDIUM]: 24,
  [TicketPriority.HIGH]: 8,
  [TicketPriority.CRITICAL]: 2
};

// Business Hours (9 AM - 6 PM)
export const BUSINESS_HOURS = {
  START: 9,
  END: 18,
  DAYS: [1, 2, 3, 4, 5] // Monday to Friday
};

// Alert Cooloff Periods (minutes)
export const ALERT_COOLOFF_PERIODS: Record<AlertSeverity, number> = {
  [AlertSeverity.INFO]: 60,
  [AlertSeverity.WARNING]: 30,
  [AlertSeverity.CRITICAL]: 5
};

// Thresholds for Auto-Alert Creation
export const ALERT_THRESHOLDS = {
  CPU_USAGE_WARNING: 75,
  CPU_USAGE_CRITICAL: 90,
  MEMORY_USAGE_WARNING: 80,
  MEMORY_USAGE_CRITICAL: 95,
  DISK_USAGE_WARNING: 85,
  DISK_USAGE_CRITICAL: 95,
  TEMPERATURE_WARNING: 75,
  TEMPERATURE_CRITICAL: 85
};

// Asset Offline Thresholds
export const ASSET_OFFLINE_THRESHOLD_MINUTES = 15;
export const ASSET_IDLE_THRESHOLD_MINUTES = 10;

// Notification Retry Policy
export const NOTIFICATION_RETRY = {
  MAX_ATTEMPTS: 3,
  INITIAL_DELAY_MS: 1000,
  MAX_DELAY_MS: 30000
};

// Runbook Execution
export const RUNBOOK_DEFAULTS = {
  STEP_TIMEOUT_MINUTES: 30,
  EXECUTION_TIMEOUT_MINUTES: 60,
  MAX_CONCURRENT_EXECUTIONS: 10
};

// Pagination
export const DEFAULT_PAGINATION = {
  TAKE: 20,
  MAX_TAKE: 100,
  MIN_TAKE: 1
};

// Client Status Labels
export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  [ClientStatus.ACTIVE]: "Active",
  [ClientStatus.INACTIVE]: "Inactive",
  [ClientStatus.SUSPENDED]: "Suspended",
  [ClientStatus.PROSPECT]: "Prospect"
};

// Ticket Status Labels
export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  [TicketStatus.NEW]: "New",
  [TicketStatus.OPEN]: "Open",
  [TicketStatus.IN_PROGRESS]: "In Progress",
  [TicketStatus.WAITING]: "Waiting on Customer",
  [TicketStatus.ON_HOLD]: "On Hold",
  [TicketStatus.RESOLVED]: "Resolved",
  [TicketStatus.CLOSED]: "Closed",
  [TicketStatus.MERGED]: "Merged"
};

// Priority Labels
export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  [TicketPriority.LOW]: "Low",
  [TicketPriority.MEDIUM]: "Medium",
  [TicketPriority.HIGH]: "High",
  [TicketPriority.CRITICAL]: "Critical"
};

// Asset Type Labels
export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  [AssetType.SERVER]: "Server",
  [AssetType.WORKSTATION]: "Workstation",
  [AssetType.LAPTOP]: "Laptop",
  [AssetType.PRINTER]: "Printer",
  [AssetType.NETWORK_DEVICE]: "Network Device",
  [AssetType.MOBILE]: "Mobile",
  [AssetType.OTHER]: "Other"
};

// Asset Status Labels
export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  [AssetStatus.ONLINE]: "Online",
  [AssetStatus.OFFLINE]: "Offline",
  [AssetStatus.IDLE]: "Idle",
  [AssetStatus.MAINTENANCE]: "Maintenance"
};

// Alert Severity Labels
export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  [AlertSeverity.INFO]: "Info",
  [AlertSeverity.WARNING]: "Warning",
  [AlertSeverity.CRITICAL]: "Critical"
};

// Alert Status Labels
export const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  [AlertStatus.ACTIVE]: "Active",
  [AlertStatus.ACKNOWLEDGED]: "Acknowledged",
  [AlertStatus.RESOLVED]: "Resolved",
  [AlertStatus.ESCALATED]: "Escalated"
};

// Contract Type Labels
export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  [ContractType.MANAGED_SERVICES]: "Managed Services",
  [ContractType.BREAK_FIX]: "Break/Fix",
  [ContractType.SOFTWARE_LICENSE]: "Software License",
  [ContractType.SUPPORT]: "Support",
  [ContractType.CUSTOM]: "Custom"
};

// Support Level Labels
export const SUPPORT_LEVEL_LABELS: Record<SupportLevel, string> = {
  [SupportLevel.BASIC]: "Basic",
  [SupportLevel.STANDARD]: "Standard",
  [SupportLevel.PREMIUM]: "Premium",
  [SupportLevel.ENTERPRISE]: "Enterprise"
};

// Notification Channel Labels
export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  [NotificationChannel.EMAIL]: "Email",
  [NotificationChannel.SLACK]: "Slack",
  [NotificationChannel.WEBHOOK]: "Webhook",
  [NotificationChannel.SMS]: "SMS",
  [NotificationChannel.IN_APP]: "In-App"
};

// Default SLA Times (in minutes)
export const DEFAULT_SLA_TIMES = {
  RESPONSE_TIME: 480, // 8 hours
  RESOLUTION_TIME: 1440 // 24 hours
};

// Ticket Number Prefix
export const TICKET_NUMBER_PREFIX = "TKT";

// Error Codes
export const ERROR_CODES = {
  // Auth Errors
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",

  // Validation Errors
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_INPUT: "INVALID_INPUT",
  MISSING_REQUIRED_FIELD: "MISSING_REQUIRED_FIELD",

  // Resource Errors
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  DUPLICATE_ENTRY: "DUPLICATE_ENTRY",

  // Business Logic Errors
  INVALID_STATUS_TRANSITION: "INVALID_STATUS_TRANSITION",
  SLA_BREACH: "SLA_BREACH",
  INSUFFICIENT_PERMISSIONS: "INSUFFICIENT_PERMISSIONS",

  // Server Errors
  INTERNAL_ERROR: "INTERNAL_ERROR",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
  DATABASE_ERROR: "DATABASE_ERROR"
};

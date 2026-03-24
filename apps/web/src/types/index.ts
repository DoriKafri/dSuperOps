export interface Ticket {
  id: string
  title: string
  description: string
  status: 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  clientId: string
  clientName: string
  assigneeId?: string
  assigneeName?: string
  createdAt: string
  updatedAt: string
  dueAt?: string
  slaBreached: boolean
  slaTimeRemaining?: number
}

export interface Asset {
  id: string
  name: string
  type: 'server' | 'workstation' | 'printer' | 'network' | 'other'
  status: 'online' | 'offline' | 'degraded'
  clientId: string
  clientName: string
  ipAddress?: string
  osType?: string
  cpuUsage?: number
  memoryUsage?: number
  diskUsage?: number
  lastSeen: string
  createdAt: string
}

export interface Client {
  id: string
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  website?: string
  industry?: string
  assetCount: number
  ticketCount: number
  activeAlerts: number
  createdAt: string
  updatedAt: string
}

export interface Alert {
  id: string
  title: string
  description: string
  severity: 'info' | 'warning' | 'critical'
  assetId: string
  assetName: string
  clientId: string
  clientName: string
  status: 'new' | 'acknowledged' | 'resolved'
  createdAt: string
  resolvedAt?: string
}

export interface Contract {
  id: string
  name: string
  clientId: string
  clientName: string
  startDate: string
  endDate: string
  value: number
  status: 'active' | 'pending' | 'expired'
  type: 'maintenance' | 'support' | 'custom'
  createdAt: string
}

export interface Script {
  id: string
  name: string
  description: string
  type: 'powershell' | 'bash' | 'python' | 'vbscript'
  content: string
  category: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface Policy {
  id: string
  name: string
  description: string
  rules: string[]
  assetCount: number
  createdAt: string
  updatedAt: string
}

export interface Runbook {
  id: string
  name: string
  description: string
  steps: RunbookStep[]
  category: string
  createdAt: string
  updatedAt: string
}

export interface RunbookStep {
  id: string
  title: string
  description: string
  action: string
  order: number
}

export interface KPICard {
  label: string
  value: number | string
  change?: number
  icon: React.ReactNode
  color: 'primary' | 'success' | 'warning' | 'danger'
}

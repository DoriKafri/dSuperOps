import React, { useState } from 'react'
import {
  TicketIcon,
  BoltIcon,
  ComputerDesktopIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { KPICard, Ticket } from '@/types'
import { StatusBadge } from '@/components/common/StatusBadge'
import { DataTable, Column } from '@/components/common/DataTable'

const mockChartData = [
  { date: 'Mar 1', tickets: 12, alerts: 4 },
  { date: 'Mar 2', tickets: 19, alerts: 3 },
  { date: 'Mar 3', tickets: 8, alerts: 2 },
  { date: 'Mar 4', tickets: 25, alerts: 8 },
  { date: 'Mar 5', tickets: 15, alerts: 5 },
  { date: 'Mar 6', tickets: 22, alerts: 6 },
  { date: 'Mar 7', tickets: 18, alerts: 4 },
]

const mockTickets: Ticket[] = [
  {
    id: '1',
    title: 'VPN Connection Failing',
    status: 'open',
    priority: 'high',
    clientName: 'Acme Corp',
    clientId: 'c1',
    createdAt: '2026-03-24T10:30:00Z',
    updatedAt: '2026-03-24T10:30:00Z',
    description: 'Users unable to connect to VPN',
    slaBreached: false,
  },
  {
    id: '2',
    title: 'Password Reset Request',
    status: 'in_progress',
    priority: 'low',
    clientName: 'Tech Solutions Ltd',
    clientId: 'c2',
    createdAt: '2026-03-23T14:20:00Z',
    updatedAt: '2026-03-24T09:15:00Z',
    description: 'User needs password reset',
    slaBreached: false,
  },
  {
    id: '3',
    title: 'Server Maintenance',
    status: 'pending',
    priority: 'medium',
    clientName: 'Global Enterprises',
    clientId: 'c3',
    createdAt: '2026-03-22T08:00:00Z',
    updatedAt: '2026-03-24T11:00:00Z',
    description: 'Monthly server maintenance scheduled',
    slaBreached: false,
  },
]

const mockAlerts = [
  { id: 'a1', title: 'High CPU Usage', severity: 'warning', asset: 'SRV-001', time: '5 min ago' },
  { id: 'a2', title: 'Disk Space Low', severity: 'critical', asset: 'WS-042', time: '12 min ago' },
  { id: 'a3', title: 'Memory Leak Detected', severity: 'warning', asset: 'SRV-003', time: '1 hour ago' },
]

export const DashboardPage: React.FC = () => {
  const [selectedMetric, setSelectedMetric] = useState<'tickets' | 'alerts'>('tickets')

  const kpiCards: KPICard[] = [
    {
      label: 'Open Tickets',
      value: 24,
      change: 3,
      icon: <TicketIcon className="w-6 h-6" />,
      color: 'primary',
    },
    {
      label: 'Active Alerts',
      value: 8,
      change: -2,
      icon: <BoltIcon className="w-6 h-6" />,
      color: 'warning',
    },
    {
      label: 'Online Assets',
      value: 142,
      change: 5,
      icon: <ComputerDesktopIcon className="w-6 h-6" />,
      color: 'success',
    },
    {
      label: 'SLA Compliance',
      value: '98.5%',
      change: 1.2,
      icon: <ShieldCheckIcon className="w-6 h-6" />,
      color: 'success',
    },
  ]

  const ticketColumns: Column<Ticket>[] = [
    {
      key: 'title',
      header: 'Title',
      sortable: true,
    },
    {
      key: 'clientName',
      header: 'Client',
      sortable: true,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (row) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium ${
            row.priority === 'urgent'
              ? 'bg-danger-100 text-danger-800'
              : row.priority === 'high'
              ? 'bg-warning-100 text-warning-800'
              : 'bg-gray-100 text-gray-800'
          }`}
        >
          {row.priority.charAt(0).toUpperCase() + row.priority.slice(1)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's your business overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((card, idx) => (
          <div key={idx} className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
                {card.change && (
                  <p
                    className={`text-sm mt-2 ${
                      card.change > 0 ? 'text-success-600' : 'text-danger-600'
                    }`}
                  >
                    {card.change > 0 ? '+' : ''}{card.change}% from last week
                  </p>
                )}
              </div>
              <div
                className={`p-3 rounded-lg ${
                  card.color === 'primary'
                    ? 'bg-primary-100 text-primary-600'
                    : card.color === 'warning'
                    ? 'bg-warning-100 text-warning-600'
                    : card.color === 'success'
                    ? 'bg-success-100 text-success-600'
                    : 'bg-danger-100 text-danger-600'
                }`}
              >
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Activity Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={mockChartData}>
              <defs>
                <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="tickets"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#colorTickets)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Asset Health</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Online', value: 142 },
                  { name: 'Offline', value: 8 },
                  { name: 'Degraded', value: 4 },
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name} ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                <Cell fill="#10b981" />
                <Cell fill="#ef4444" />
                <Cell fill="#f59e0b" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">Recent Tickets</h2>
            <a href="/tickets" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View all
            </a>
          </div>
          <DataTable columns={ticketColumns} data={mockTickets} />
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">Recent Alerts</h2>
            <a href="/alerts" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View all
            </a>
          </div>

          <div className="space-y-4">
            {mockAlerts.map((alert) => (
              <div key={alert.id} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 ${
                      alert.severity === 'critical'
                        ? 'bg-danger-600'
                        : alert.severity === 'warning'
                        ? 'bg-warning-600'
                        : 'bg-blue-600'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{alert.title}</p>
                    <p className="text-xs text-gray-500 mt-1">{alert.asset}</p>
                    <p className="text-xs text-gray-400 mt-1">{alert.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

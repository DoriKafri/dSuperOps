import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusIcon, FunnelIcon } from '@heroicons/react/24/outline'
import { Ticket } from '@/types'
import { DataTable, Column } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

const mockTickets: Ticket[] = [
  {
    id: '1',
    title: 'VPN Connection Failing',
    description: 'Users unable to connect to VPN',
    status: 'open',
    priority: 'high',
    clientId: 'c1',
    clientName: 'Acme Corp',
    assigneeName: 'John Smith',
    createdAt: '2026-03-24T10:30:00Z',
    updatedAt: '2026-03-24T10:30:00Z',
    slaBreached: false,
  },
  {
    id: '2',
    title: 'Password Reset Request',
    description: 'User needs password reset',
    status: 'in_progress',
    priority: 'low',
    clientId: 'c2',
    clientName: 'Tech Solutions Ltd',
    assigneeName: 'Sarah Johnson',
    createdAt: '2026-03-23T14:20:00Z',
    updatedAt: '2026-03-24T09:15:00Z',
    slaBreached: false,
  },
  {
    id: '3',
    title: 'Server Maintenance',
    description: 'Monthly server maintenance scheduled',
    status: 'pending',
    priority: 'medium',
    clientId: 'c3',
    clientName: 'Global Enterprises',
    createdAt: '2026-03-22T08:00:00Z',
    updatedAt: '2026-03-24T11:00:00Z',
    slaBreached: false,
  },
  {
    id: '4',
    title: 'Software Installation',
    description: 'Install Office 365 on 5 machines',
    status: 'resolved',
    priority: 'medium',
    clientId: 'c1',
    clientName: 'Acme Corp',
    assigneeName: 'Mike Davis',
    createdAt: '2026-03-20T10:00:00Z',
    updatedAt: '2026-03-24T15:30:00Z',
    slaBreached: false,
  },
  {
    id: '5',
    title: 'Critical Security Patch',
    description: 'Apply critical Windows security patches',
    status: 'open',
    priority: 'urgent',
    clientId: 'c4',
    clientName: 'Innovation Labs',
    createdAt: '2026-03-24T08:00:00Z',
    updatedAt: '2026-03-24T12:00:00Z',
    slaBreached: true,
  },
]

type StatusFilter = Ticket['status'] | 'all'
type PriorityFilter = Ticket['priority'] | 'all'

export const TicketListPage: React.FC = () => {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())

  const filteredTickets = useMemo(() => {
    return mockTickets.filter((ticket) => {
      const statusMatch = statusFilter === 'all' || ticket.status === statusFilter
      const priorityMatch = priorityFilter === 'all' || ticket.priority === priorityFilter
      const searchMatch = !searchQuery ||
        ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.clientName.toLowerCase().includes(searchQuery.toLowerCase())
      return statusMatch && priorityMatch && searchMatch
    })
  }, [statusFilter, priorityFilter, searchQuery])

  const columns: Column<Ticket>[] = [
    {
      key: 'title',
      header: 'Title',
      sortable: true,
      render: (row) => (
        <button
          onClick={() => navigate(`/tickets/${row.id}`)}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          {row.title}
        </button>
      ),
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
              : row.priority === 'medium'
              ? 'bg-blue-100 text-blue-800'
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
    {
      key: 'assigneeName',
      header: 'Assigned To',
      sortable: true,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      render: (row) => formatDistanceToNow(new Date(row.createdAt), { addSuffix: true }),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tickets</h1>
          <p className="text-gray-600 mt-1">{filteredTickets.length} tickets</p>
        </div>
        <button
          onClick={() => navigate('/tickets/new')}
          className="btn-primary flex items-center gap-2"
        >
          <PlusIcon className="w-5 h-5" />
          New Ticket
        </button>
      </div>

      <div className="card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
          <input
            type="text"
            placeholder="Search by title or client..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-base w-full"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="input-base w-full"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
              className="input-base w-full"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        {selectedRows.size > 0 && (
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
            <span className="text-sm font-medium text-blue-900">
              {selectedRows.size} ticket{selectedRows.size !== 1 ? 's' : ''} selected
            </span>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Assign
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Change Status
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Delete
            </button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={filteredTickets}
        selectable
        selectedRows={selectedRows}
        onSelectRows={setSelectedRows}
        onRowClick={(ticket) => navigate(`/tickets/${ticket.id}`)}
      />
    </div>
  )
}

import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusIcon } from '@heroicons/react/24/outline'
import { Client } from '@/types'
import { DataTable, Column } from '@/components/common/DataTable'

const mockClients: Client[] = [
  {
    id: 'c1',
    name: 'Acme Corp',
    email: 'admin@acme.com',
    phone: '+1-555-0101',
    address: '123 Business Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    website: 'acme.com',
    industry: 'Finance',
    assetCount: 42,
    ticketCount: 12,
    activeAlerts: 2,
    createdAt: '2025-06-01T10:00:00Z',
    updatedAt: '2026-03-24T11:30:00Z',
  },
  {
    id: 'c2',
    name: 'Tech Solutions Ltd',
    email: 'contact@techsol.com',
    phone: '+1-555-0102',
    address: '456 Tech Park',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    website: 'techsol.com',
    industry: 'Technology',
    assetCount: 28,
    ticketCount: 5,
    activeAlerts: 0,
    createdAt: '2025-07-15T14:20:00Z',
    updatedAt: '2026-03-24T10:00:00Z',
  },
  {
    id: 'c3',
    name: 'Global Enterprises',
    email: 'it@globalenterprises.com',
    phone: '+1-555-0103',
    address: '789 Enterprise Blvd',
    city: 'Chicago',
    state: 'IL',
    zipCode: '60601',
    website: 'globalenterprises.com',
    industry: 'Manufacturing',
    assetCount: 156,
    ticketCount: 24,
    activeAlerts: 5,
    createdAt: '2025-05-10T09:00:00Z',
    updatedAt: '2026-03-24T08:45:00Z',
  },
  {
    id: 'c4',
    name: 'Innovation Labs',
    email: 'support@innovationlabs.com',
    phone: '+1-555-0104',
    address: '321 Innovation Drive',
    city: 'Austin',
    state: 'TX',
    zipCode: '78704',
    website: 'innovationlabs.com',
    industry: 'Software',
    assetCount: 18,
    ticketCount: 3,
    activeAlerts: 1,
    createdAt: '2025-09-20T11:15:00Z',
    updatedAt: '2026-03-23T16:30:00Z',
  },
]

export const ClientListPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())

  const filteredClients = useMemo(() => {
    return mockClients.filter((client) => {
      const searchMatch = !searchQuery ||
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.industry?.toLowerCase().includes(searchQuery.toLowerCase())
      return searchMatch
    })
  }, [searchQuery])

  const columns: Column<Client>[] = [
    {
      key: 'name',
      header: 'Company Name',
      sortable: true,
      render: (row) => (
        <button
          onClick={() => navigate(`/clients/${row.id}`)}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          {row.name}
        </button>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
    },
    {
      key: 'industry',
      header: 'Industry',
      sortable: true,
    },
    {
      key: 'assetCount',
      header: 'Assets',
      sortable: true,
      render: (row) => (
        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm font-medium">
          {row.assetCount}
        </span>
      ),
    },
    {
      key: 'ticketCount',
      header: 'Tickets',
      sortable: true,
      render: (row) => (
        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-sm font-medium">
          {row.ticketCount}
        </span>
      ),
    },
    {
      key: 'activeAlerts',
      header: 'Alerts',
      sortable: true,
      render: (row) => {
        if (row.activeAlerts === 0) {
          return <span className="text-green-600 font-medium">None</span>
        }
        return (
          <span className={`px-2 py-1 rounded text-sm font-medium ${
            row.activeAlerts > 3 ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
          }`}>
            {row.activeAlerts}
          </span>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-600 mt-1">{filteredClients.length} clients</p>
        </div>
        <button
          onClick={() => navigate('/clients/new')}
          className="btn-primary flex items-center gap-2"
        >
          <PlusIcon className="w-5 h-5" />
          New Client
        </button>
      </div>

      <div className="card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
          <input
            type="text"
            placeholder="Search by name, email, or industry..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-base w-full"
          />
        </div>

        {selectedRows.size > 0 && (
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
            <span className="text-sm font-medium text-blue-900">
              {selectedRows.size} client{selectedRows.size !== 1 ? 's' : ''} selected
            </span>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Send Message
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Export
            </button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={filteredClients}
        selectable
        selectedRows={selectedRows}
        onSelectRows={setSelectedRows}
        onRowClick={(client) => navigate(`/clients/${client.id}`)}
      />
    </div>
  )
}

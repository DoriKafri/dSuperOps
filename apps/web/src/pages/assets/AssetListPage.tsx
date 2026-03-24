import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Asset } from '@/types'
import { DataTable, Column } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

const mockAssets: Asset[] = [
  {
    id: 'a1',
    name: 'SRV-001',
    type: 'server',
    status: 'online',
    clientId: 'c1',
    clientName: 'Acme Corp',
    ipAddress: '192.168.1.10',
    osType: 'Windows Server 2019',
    cpuUsage: 45,
    memoryUsage: 62,
    diskUsage: 78,
    lastSeen: '2026-03-24T11:30:00Z',
    createdAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'a2',
    name: 'WS-042',
    type: 'workstation',
    status: 'offline',
    clientId: 'c2',
    clientName: 'Tech Solutions Ltd',
    ipAddress: '192.168.1.42',
    osType: 'Windows 10',
    cpuUsage: 0,
    memoryUsage: 0,
    diskUsage: 0,
    lastSeen: '2026-03-24T08:15:00Z',
    createdAt: '2026-02-15T10:00:00Z',
  },
  {
    id: 'a3',
    name: 'SRV-003',
    type: 'server',
    status: 'degraded',
    clientId: 'c3',
    clientName: 'Global Enterprises',
    ipAddress: '192.168.1.20',
    osType: 'Ubuntu 20.04',
    cpuUsage: 92,
    memoryUsage: 88,
    diskUsage: 95,
    lastSeen: '2026-03-24T11:25:00Z',
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'a4',
    name: 'PRINTER-01',
    type: 'printer',
    status: 'online',
    clientId: 'c1',
    clientName: 'Acme Corp',
    ipAddress: '192.168.1.50',
    lastSeen: '2026-03-24T11:20:00Z',
    createdAt: '2026-03-10T12:00:00Z',
  },
]

type AssetType = Asset['type'] | 'all'
type AssetStatus = Asset['status'] | 'all'

export const AssetListPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<AssetType>('all')
  const [statusFilter, setStatusFilter] = useState<AssetStatus>('all')
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())

  const filteredAssets = useMemo(() => {
    return mockAssets.filter((asset) => {
      const searchMatch = !searchQuery ||
        asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (asset.ipAddress?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      const typeMatch = typeFilter === 'all' || asset.type === typeFilter
      const statusMatch = statusFilter === 'all' || asset.status === statusFilter
      return searchMatch && typeMatch && statusMatch
    })
  }, [searchQuery, typeFilter, statusFilter])

  const columns: Column<Asset>[] = [
    {
      key: 'name',
      header: 'Asset Name',
      sortable: true,
      render: (row) => (
        <button
          onClick={() => navigate(`/assets/${row.id}`)}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          {row.name}
        </button>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortable: true,
      render: (row) => (
        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium capitalize">
          {row.type}
        </span>
      ),
    },
    {
      key: 'clientName',
      header: 'Client',
      sortable: true,
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      sortable: true,
      render: (row) => row.ipAddress || '-',
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'cpuUsage',
      header: 'CPU',
      sortable: true,
      render: (row) => {
        if (!row.cpuUsage) return '-'
        return (
          <div className="flex items-center gap-2">
            <div className="w-12 bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${
                  row.cpuUsage > 80 ? 'bg-danger-600' : row.cpuUsage > 50 ? 'bg-warning-600' : 'bg-success-600'
                }`}
                style={{ width: `${row.cpuUsage}%` }}
              />
            </div>
            <span className="text-xs font-medium text-gray-600">{row.cpuUsage}%</span>
          </div>
        )
      },
    },
    {
      key: 'memoryUsage',
      header: 'Memory',
      sortable: true,
      render: (row) => {
        if (!row.memoryUsage) return '-'
        return (
          <div className="flex items-center gap-2">
            <div className="w-12 bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${
                  row.memoryUsage > 80 ? 'bg-danger-600' : row.memoryUsage > 50 ? 'bg-warning-600' : 'bg-success-600'
                }`}
                style={{ width: `${row.memoryUsage}%` }}
              />
            </div>
            <span className="text-xs font-medium text-gray-600">{row.memoryUsage}%</span>
          </div>
        )
      },
    },
    {
      key: 'lastSeen',
      header: 'Last Seen',
      sortable: true,
      render: (row) => formatDistanceToNow(new Date(row.lastSeen), { addSuffix: true }),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Assets</h1>
        <p className="text-gray-600 mt-1">{filteredAssets.length} assets</p>
      </div>

      <div className="card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
          <input
            type="text"
            placeholder="Search by name, client, or IP address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-base w-full"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Asset Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AssetType)}
              className="input-base w-full"
            >
              <option value="all">All Types</option>
              <option value="server">Server</option>
              <option value="workstation">Workstation</option>
              <option value="printer">Printer</option>
              <option value="network">Network</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AssetStatus)}
              className="input-base w-full"
            >
              <option value="all">All Statuses</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="degraded">Degraded</option>
            </select>
          </div>
        </div>

        {selectedRows.size > 0 && (
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
            <span className="text-sm font-medium text-blue-900">
              {selectedRows.size} asset{selectedRows.size !== 1 ? 's' : ''} selected
            </span>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Run Script
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Apply Policy
            </button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={filteredAssets}
        selectable
        selectedRows={selectedRows}
        onSelectRows={setSelectedRows}
        onRowClick={(asset) => navigate(`/assets/${asset.id}`)}
      />
    </div>
  )
}

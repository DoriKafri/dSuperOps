import React, { useState, useMemo } from 'react'
import { Alert } from '@/types'
import { StatusBadge } from '@/components/common/StatusBadge'
import { CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNow } from 'date-fns'

const mockAlerts: Alert[] = [
  {
    id: 'a1',
    title: 'Disk Space Low',
    description: 'Disk C: is running low on space. Only 5% free.',
    severity: 'critical',
    assetId: 'as1',
    assetName: 'WS-042',
    clientId: 'c2',
    clientName: 'Tech Solutions Ltd',
    status: 'new',
    createdAt: '2026-03-24T11:45:00Z',
  },
  {
    id: 'a2',
    title: 'High CPU Usage',
    description: 'CPU usage sustained above 90% for 15 minutes',
    severity: 'warning',
    assetId: 'as2',
    assetName: 'SRV-003',
    clientId: 'c3',
    clientName: 'Global Enterprises',
    status: 'new',
    createdAt: '2026-03-24T11:30:00Z',
  },
  {
    id: 'a3',
    title: 'Memory Leak Detected',
    description: 'Process svchost.exe consuming excessive memory',
    severity: 'warning',
    assetId: 'as2',
    assetName: 'SRV-003',
    clientId: 'c3',
    clientName: 'Global Enterprises',
    status: 'acknowledged',
    createdAt: '2026-03-24T10:15:00Z',
  },
  {
    id: 'a4',
    title: 'Backup Failed',
    description: 'Daily backup job failed to complete',
    severity: 'critical',
    assetId: 'as3',
    assetName: 'SRV-001',
    clientId: 'c1',
    clientName: 'Acme Corp',
    status: 'acknowledged',
    createdAt: '2026-03-24T08:00:00Z',
  },
  {
    id: 'a5',
    title: 'Security Update Available',
    description: '5 critical security updates available for Windows',
    severity: 'info',
    assetId: 'as4',
    assetName: 'WS-101',
    clientId: 'c4',
    clientName: 'Innovation Labs',
    status: 'resolved',
    createdAt: '2026-03-23T14:30:00Z',
    resolvedAt: '2026-03-24T09:20:00Z',
  },
]

type SeverityFilter = Alert['severity'] | 'all'
type StatusFilter = Alert['status'] | 'all'

export const AlertsPage: React.FC = () => {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('new')
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null)

  const filteredAlerts = useMemo(() => {
    return mockAlerts.filter((alert) => {
      const severityMatch = severityFilter === 'all' || alert.severity === severityFilter
      const statusMatch = statusFilter === 'all' || alert.status === statusFilter
      return severityMatch && statusMatch
    })
  }, [severityFilter, statusFilter])

  const getSeverityColor = (severity: Alert['severity']): string => {
    switch (severity) {
      case 'critical':
        return 'border-l-danger-600 bg-danger-50'
      case 'warning':
        return 'border-l-warning-600 bg-warning-50'
      default:
        return 'border-l-blue-600 bg-blue-50'
    }
  }

  const getSeverityBadgeColor = (severity: Alert['severity']): string => {
    switch (severity) {
      case 'critical':
        return 'bg-danger-100 text-danger-800'
      case 'warning':
        return 'bg-warning-100 text-warning-800'
      default:
        return 'bg-blue-100 text-blue-800'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Alerts</h1>
        <p className="text-gray-600 mt-1">Real-time monitoring alerts from your infrastructure</p>
      </div>

      <div className="card p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as SeverityFilter)}
              className="input-base w-full"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="input-base w-full"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Stats</label>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-danger-50 rounded p-2 text-center">
                <p className="text-lg font-bold text-danger-600">{mockAlerts.filter(a => a.severity === 'critical').length}</p>
                <p className="text-xs text-danger-800">Critical</p>
              </div>
              <div className="bg-warning-50 rounded p-2 text-center">
                <p className="text-lg font-bold text-warning-600">{mockAlerts.filter(a => a.severity === 'warning').length}</p>
                <p className="text-xs text-warning-800">Warning</p>
              </div>
              <div className="bg-blue-50 rounded p-2 text-center">
                <p className="text-lg font-bold text-blue-600">{mockAlerts.filter(a => a.status === 'new').length}</p>
                <p className="text-xs text-blue-800">New</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              onClick={() => setSelectedAlert(alert)}
              className={`border-l-4 p-4 rounded-r-lg cursor-pointer transition-all ${getSeverityColor(alert.severity)} ${
                selectedAlert?.id === alert.id ? 'ring-2 ring-primary-500' : 'hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3 flex-1">
                  <div
                    className={`w-3 h-3 rounded-full flex-shrink-0 ${
                      alert.severity === 'critical'
                        ? 'bg-danger-600'
                        : alert.severity === 'warning'
                        ? 'bg-warning-600'
                        : 'bg-blue-600'
                    }`}
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{alert.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded ${getSeverityBadgeColor(alert.severity)}`}>
                    {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                  </span>
                  <StatusBadge status={alert.status} />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500 mt-3 pt-3 border-t border-gray-300 border-opacity-30">
                <div className="space-x-3">
                  <span>{alert.assetName}</span>
                  <span>•</span>
                  <span>{alert.clientName}</span>
                </div>
                <span>{formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}</span>
              </div>
            </div>
          ))}

          {filteredAlerts.length === 0 && (
            <div className="text-center py-12 card">
              <p className="text-gray-500 text-lg">No alerts found</p>
              <p className="text-gray-400 text-sm mt-2">Try adjusting your filters</p>
            </div>
          )}
        </div>

        {selectedAlert && (
          <div className="card p-6 sticky top-24">
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Alert Details</h2>
              <button
                onClick={() => setSelectedAlert(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Title</p>
                <p className="text-sm font-medium text-gray-900">{selectedAlert.title}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Description</p>
                <p className="text-sm text-gray-700">{selectedAlert.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Asset</p>
                  <p className="text-sm font-medium text-gray-900">{selectedAlert.assetName}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Client</p>
                  <p className="text-sm font-medium text-gray-900">{selectedAlert.clientName}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Status</p>
                <StatusBadge status={selectedAlert.status} />
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Created</p>
                <p className="text-sm text-gray-700">
                  {formatDistanceToNow(new Date(selectedAlert.createdAt), { addSuffix: true })}
                </p>
              </div>

              <div className="flex gap-2 pt-4">
                {selectedAlert.status !== 'acknowledged' && (
                  <button className="flex-1 btn-primary text-sm flex items-center justify-center gap-2">
                    <CheckIcon className="w-4 h-4" />
                    Acknowledge
                  </button>
                )}
                {selectedAlert.status !== 'resolved' && (
                  <button className="flex-1 btn-secondary text-sm">
                    Resolve
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

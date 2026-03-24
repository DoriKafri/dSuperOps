import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { Tab } from '@headlessui/react'
import { Asset } from '@/types'
import { StatusBadge } from '@/components/common/StatusBadge'
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import clsx from 'clsx'

const mockAsset: Asset = {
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
}

const mockMetricsData = [
  { time: '00:00', cpu: 35, memory: 45, disk: 75 },
  { time: '04:00', cpu: 28, memory: 42, disk: 75 },
  { time: '08:00', cpu: 45, memory: 62, disk: 78 },
  { time: '12:00', cpu: 65, memory: 68, disk: 78 },
  { time: '16:00', cpu: 58, memory: 65, disk: 78 },
  { time: '20:00', cpu: 42, memory: 58, disk: 78 },
]

export const AssetDetailPage: React.FC = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [asset] = useState(mockAsset)

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/assets')}
        className="flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Back to Assets
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{asset.name}</h1>
                <p className="text-gray-500 text-sm mt-1">{asset.ipAddress}</p>
              </div>
              <StatusBadge status={asset.status} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-6 border-b border-gray-200">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Type</p>
                <p className="text-sm font-medium text-gray-900 capitalize">{asset.type}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Client</p>
                <p className="text-sm font-medium text-gray-900">{asset.clientName}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">OS</p>
                <p className="text-sm font-medium text-gray-900">{asset.osType}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Last Seen</p>
                <p className="text-sm font-medium text-gray-900">2 minutes ago</p>
              </div>
            </div>
          </div>

          <Tab.Group>
            <Tab.List className="card border-b border-gray-200 flex space-x-0">
              {['Metrics', 'Software', 'Network', 'Alerts', 'Scripts'].map((tab) => (
                <Tab key={tab} className={({ selected }) =>
                  clsx(
                    'px-4 py-3 font-medium border-b-2 transition-colors',
                    selected
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  )
                }>
                  {tab}
                </Tab>
              ))}
            </Tab.List>

            <Tab.Panels>
              <Tab.Panel className="card p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
                    <p className="text-xs font-semibold text-blue-600 uppercase mb-1">CPU Usage</p>
                    <p className="text-3xl font-bold text-blue-900">{asset.cpuUsage}%</p>
                    <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${asset.cpuUsage}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
                    <p className="text-xs font-semibold text-purple-600 uppercase mb-1">Memory Usage</p>
                    <p className="text-3xl font-bold text-purple-900">{asset.memoryUsage}%</p>
                    <div className="w-full bg-purple-200 rounded-full h-2 mt-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full"
                        style={{ width: `${asset.memoryUsage}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4">
                    <p className="text-xs font-semibold text-orange-600 uppercase mb-1">Disk Usage</p>
                    <p className="text-3xl font-bold text-orange-900">{asset.diskUsage}%</p>
                    <div className="w-full bg-orange-200 rounded-full h-2 mt-2">
                      <div
                        className="bg-orange-600 h-2 rounded-full"
                        style={{ width: `${asset.diskUsage}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">24-Hour Metrics</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={mockMetricsData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="cpu" stroke="#3b82f6" name="CPU %" />
                      <Line type="monotone" dataKey="memory" stroke="#8b5cf6" name="Memory %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Tab.Panel>

              <Tab.Panel className="card p-6">
                <div className="space-y-2">
                  {['Windows Server 2019', 'SQL Server 2019', 'IIS 10.0', 'Chrome 120.0', 'Adobe Reader DC'].map((software, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-900">{software}</span>
                      <span className="text-xs text-gray-500">Installed</span>
                    </div>
                  ))}
                </div>
              </Tab.Panel>

              <Tab.Panel className="card p-6">
                <div className="space-y-3">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900">Ethernet</p>
                    <p className="text-xs text-gray-600 mt-1">IP: 192.168.1.10</p>
                    <p className="text-xs text-gray-600">MAC: 00:1A:2B:3C:4D:5E</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900">Gateway</p>
                    <p className="text-xs text-gray-600 mt-1">192.168.1.1</p>
                  </div>
                </div>
              </Tab.Panel>

              <Tab.Panel className="card p-6">
                <div className="space-y-2">
                  {[
                    { title: 'CPU above 80%', severity: 'warning' },
                    { title: 'Memory leak detected', severity: 'critical' },
                  ].map((alert, idx) => (
                    <div key={idx} className={`p-4 rounded-lg ${
                      alert.severity === 'critical' ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'
                    }`}>
                      <p className={`text-sm font-medium ${
                        alert.severity === 'critical' ? 'text-red-800' : 'text-yellow-800'
                      }`}>
                        {alert.title}
                      </p>
                    </div>
                  ))}
                </div>
              </Tab.Panel>

              <Tab.Panel className="card p-6">
                <button className="btn-primary w-full">
                  Run Script
                </button>
              </Tab.Panel>
            </Tab.Panels>
          </Tab.Group>
        </div>

        <div className="card p-4">
          <h3 className="text-sm font-bold text-gray-900 uppercase mb-4">Quick Actions</h3>
          <div className="space-y-2">
            <button className="w-full btn-primary text-sm">
              Restart Device
            </button>
            <button className="w-full btn-secondary text-sm">
              Run Scan
            </button>
            <button className="w-full btn-secondary text-sm">
              Apply Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

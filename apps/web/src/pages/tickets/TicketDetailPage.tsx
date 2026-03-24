import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Tab } from '@headlessui/react'
import { Ticket } from '@/types'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const mockTicket: Ticket = {
  id: '1',
  title: 'VPN Connection Failing',
  description: 'Users unable to connect to VPN from remote locations. Error: "Unable to establish connection"',
  status: 'open',
  priority: 'high',
  clientId: 'c1',
  clientName: 'Acme Corp',
  assigneeName: 'John Smith',
  createdAt: '2026-03-24T10:30:00Z',
  updatedAt: '2026-03-24T10:30:00Z',
  dueAt: '2026-03-26T10:30:00Z',
  slaBreached: false,
  slaTimeRemaining: 36,
}

const mockNotes = [
  {
    id: '1',
    author: 'John Smith',
    isInternal: false,
    content: 'I\'ve restarted the VPN server and will monitor the connection.',
    createdAt: '2026-03-24T11:15:00Z',
  },
  {
    id: '2',
    author: 'Sarah Johnson',
    isInternal: true,
    content: 'This might be related to the recent firewall rule change. Checking with IT.',
    createdAt: '2026-03-24T10:45:00Z',
  },
]

const mockTimeEntries = [
  { id: '1', user: 'John Smith', duration: 1.5, description: 'Initial diagnosis and VPN server restart' },
  { id: '2', user: 'Sarah Johnson', duration: 0.75, description: 'Firewall investigation' },
]

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState(mockTicket)
  const [newNote, setNewNote] = useState('')
  const [isInternal, setIsInternal] = useState(false)

  const handleStatusChange = (newStatus: Ticket['status']) => {
    setTicket({ ...ticket, status: newStatus })
  }

  const handleAddNote = () => {
    if (newNote.trim()) {
      setNewNote('')
    }
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/tickets')}
        className="flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Back to Tickets
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{ticket.title}</h1>
                <p className="text-gray-500 text-sm mt-1">Ticket #{ticket.id}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={ticket.status} />
              </div>
            </div>

            <p className="text-gray-700 mb-6">{ticket.description}</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-200">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Client</p>
                <p className="text-sm font-medium text-gray-900">{ticket.clientName}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Priority</p>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    ticket.priority === 'urgent'
                      ? 'bg-danger-100 text-danger-800'
                      : ticket.priority === 'high'
                      ? 'bg-warning-100 text-warning-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Assigned To</p>
                <p className="text-sm font-medium text-gray-900">{ticket.assigneeName || '-'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">SLA Time</p>
                <p className={`text-sm font-medium ${ticket.slaBreached ? 'text-danger-600' : 'text-success-600'}`}>
                  {ticket.slaTimeRemaining}h remaining
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              {ticket.status !== 'resolved' && (
                <button
                  onClick={() => handleStatusChange('resolved')}
                  className="btn-primary flex items-center gap-2"
                >
                  <CheckIcon className="w-4 h-4" />
                  Mark Resolved
                </button>
              )}
              {ticket.status !== 'closed' && (
                <button
                  onClick={() => handleStatusChange('closed')}
                  className="btn-secondary flex items-center gap-2"
                >
                  <XMarkIcon className="w-4 h-4" />
                  Close Ticket
                </button>
              )}
            </div>
          </div>

          <Tab.Group>
            <Tab.List className="card border-b border-gray-200 flex space-x-0">
              {['Activity', 'Time Entries'].map((tab) => (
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
              <Tab.Panel className="card p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Notes & Timeline</h3>

                  <div className="space-y-4 mb-6">
                    {mockNotes.map((note) => (
                      <div key={note.id} className={`p-4 rounded-lg ${note.isInternal ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50 border border-gray-200'}`}>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium text-gray-900">{note.author}</p>
                            {note.isInternal && (
                              <span className="inline-block mt-1 px-2 py-1 text-xs font-semibold bg-yellow-100 text-yellow-800 rounded">
                                Internal
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            {formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                        <p className="text-gray-700 text-sm">{note.content}</p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Add Note
                    </label>
                    <textarea
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Type your note here..."
                      className="input-base mb-3 h-24"
                    />
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={isInternal}
                          onChange={(e) => setIsInternal(e.target.checked)}
                          className="w-4 h-4 rounded"
                        />
                        Internal note
                      </label>
                      <button
                        onClick={handleAddNote}
                        className="btn-primary"
                      >
                        Add Note
                      </button>
                    </div>
                  </div>
                </div>
              </Tab.Panel>

              <Tab.Panel className="card p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Time Entries</h3>
                <div className="space-y-2">
                  {mockTimeEntries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{entry.user}</p>
                        <p className="text-sm text-gray-600">{entry.description}</p>
                      </div>
                      <p className="font-bold text-gray-900">{entry.duration}h</p>
                    </div>
                  ))}
                  <div className="flex items-center justify-between p-3 bg-primary-50 rounded-lg border border-primary-200">
                    <p className="font-medium text-gray-900">Total Time</p>
                    <p className="font-bold text-primary-600">2.25h</p>
                  </div>
                </div>
              </Tab.Panel>
            </Tab.Panels>
          </Tab.Group>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="text-sm font-bold text-gray-900 uppercase mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Assign to..."
                className="input-base text-sm"
              />
              <select className="input-base text-sm">
                <option>Change Status</option>
                <option>Open</option>
                <option>In Progress</option>
                <option>Pending</option>
                <option>Resolved</option>
                <option>Closed</option>
              </select>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="text-sm font-bold text-gray-900 uppercase mb-4">Details</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-500">Created</p>
                <p className="font-medium text-gray-900">
                  {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Due Date</p>
                <p className="font-medium text-gray-900">
                  {ticket.dueAt ? formatDistanceToNow(new Date(ticket.dueAt), { addSuffix: true }) : '-'}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Updated</p>
                <p className="font-medium text-gray-900">
                  {formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import React from 'react'
import clsx from 'clsx'

type Status = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed' | 'online' | 'offline' | 'degraded' | 'new' | 'acknowledged' | 'active' | 'expired'
type Severity = 'info' | 'warning' | 'critical'

interface StatusBadgeProps {
  status: Status | Severity
  className?: string
}

const getStatusColor = (status: string): string => {
  switch (status) {
    case 'open':
    case 'new':
      return 'bg-blue-100 text-blue-800'
    case 'in_progress':
      return 'bg-blue-100 text-blue-800'
    case 'pending':
      return 'bg-yellow-100 text-yellow-800'
    case 'resolved':
    case 'closed':
    case 'acknowledged':
      return 'bg-green-100 text-green-800'
    case 'online':
    case 'active':
      return 'bg-green-100 text-green-800'
    case 'offline':
      return 'bg-red-100 text-red-800'
    case 'degraded':
      return 'bg-yellow-100 text-yellow-800'
    case 'expired':
      return 'bg-gray-100 text-gray-800'
    case 'warning':
      return 'bg-warning-100 text-warning-800'
    case 'critical':
      return 'bg-danger-100 text-danger-800'
    case 'info':
      return 'bg-blue-100 text-blue-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getStatusLabel = (status: string): string => {
  return status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium',
        getStatusColor(status),
        className
      )}
    >
      {getStatusLabel(status)}
    </span>
  )
}

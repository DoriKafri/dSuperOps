import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  SquaresPlusIcon,
  TicketIcon,
  UserGroupIcon,
  RectangleStackIcon,
  CheckCircleIcon,
  SparklesIcon,
  Cog8ToothIcon,
  BoltIcon,
  ChartBarIcon,
  ComputerDesktopIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline'
import clsx from 'clsx'

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
  badge?: number
}

interface NavSection {
  title: string
  items: NavItem[]
}

const sections: NavSection[] = [
  {
    title: 'PSA',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: <SquaresPlusIcon className="w-5 h-5" /> },
      { label: 'Tickets', path: '/tickets', icon: <TicketIcon className="w-5 h-5" /> },
      { label: 'Clients', path: '/clients', icon: <UserGroupIcon className="w-5 h-5" /> },
      { label: 'Contracts', path: '/contracts', icon: <RectangleStackIcon className="w-5 h-5" /> },
      { label: 'Projects', path: '/projects', icon: <CheckCircleIcon className="w-5 h-5" /> },
    ],
  },
  {
    title: 'RMM',
    items: [
      { label: 'Assets', path: '/assets', icon: <ComputerDesktopIcon className="w-5 h-5" /> },
      { label: 'Alerts', path: '/alerts', icon: <BoltIcon className="w-5 h-5" /> },
      { label: 'Policies', path: '/policies', icon: <ClipboardDocumentListIcon className="w-5 h-5" /> },
      { label: 'Scripts', path: '/scripts', icon: <SparklesIcon className="w-5 h-5" /> },
      { label: 'Patches', path: '/patches', icon: <CheckCircleIcon className="w-5 h-5" /> },
    ],
  },
  {
    title: 'AUTOMATION',
    items: [
      { label: 'Runbooks', path: '/runbooks', icon: <BoltIcon className="w-5 h-5" /> },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { label: 'Reports', path: '/reports', icon: <ChartBarIcon className="w-5 h-5" /> },
    ],
  },
]

interface SidebarProps {
  collapsed?: boolean
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed = false }) => {
  const location = useLocation()

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  return (
    <aside
      className={clsx(
        'bg-gray-900 text-white transition-all duration-300',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="p-4 border-b border-gray-800">
        <h1 className={clsx('font-bold text-xl', collapsed && 'text-center')}>
          {collapsed ? 'dSO' : 'dSuperOps'}
        </h1>
      </div>

      <nav className="overflow-y-auto h-[calc(100vh-80px)]">
        {sections.map((section) => (
          <div key={section.title} className="mb-6">
            <h3
              className={clsx(
                'px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider',
                collapsed && 'text-center'
              )}
            >
              {!collapsed && section.title}
            </h3>

            <ul className="space-y-1 px-2">
              {section.items.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors whitespace-nowrap',
                      isActive(item.path)
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-300 hover:bg-gray-800'
                    )}
                  >
                    {item.icon}
                    {!collapsed && (
                      <>
                        <span className="flex-1">{item.label}</span>
                        {item.badge && (
                          <span className="bg-red-500 text-xs font-bold px-2 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-gray-800 p-4">
        <Link
          to="/settings"
          className={clsx(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-gray-300 hover:bg-gray-800 transition-colors',
            isActive('/settings') && 'bg-primary-600 text-white'
          )}
        >
          <Cog8ToothIcon className="w-5 h-5" />
          {!collapsed && <span>Settings</span>}
        </Link>
      </div>
    </aside>
  )
}

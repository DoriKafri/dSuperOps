import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MagnifyingGlassIcon, BellIcon, UserCircleIcon } from '@heroicons/react/24/outline'
import { Menu, Transition } from '@headlessui/react'
import { Fragment } from 'react'
import { useAuthStore } from '@/lib/auth'
import clsx from 'clsx'

export const TopBar: React.FC = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [notifications] = useState([
    { id: '1', title: 'Ticket #123 assigned to you', read: false },
    { id: '2', title: 'Alert resolved', read: true },
  ])

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex-1 max-w-lg">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets, clients, assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex items-center gap-6 ml-6">
          <Menu as="div" className="relative">
            <Menu.Button className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors">
              <BellIcon className="w-6 h-6" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Menu.Button>

            <Transition
              as={Fragment}
              enter="transition ease-out duration-100"
              enterFrom="transform opacity-0 scale-95"
              enterTo="transform opacity-100 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="transform opacity-100 scale-100"
              leaveTo="transform opacity-0 scale-95"
            >
              <Menu.Items className="absolute right-0 mt-2 w-64 origin-top-right divide-y divide-gray-100 rounded-lg bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                <div className="px-4 py-3 text-sm font-semibold text-gray-900">
                  Notifications
                </div>

                <div className="max-h-96 overflow-y-auto">
                  {notifications.map((notif) => (
                    <Menu.Item key={notif.id}>
                      {({ active }) => (
                        <div
                          className={clsx(
                            'px-4 py-3 text-sm cursor-pointer border-l-2',
                            active && 'bg-gray-50',
                            notif.read ? 'border-l-transparent' : 'border-l-primary-600'
                          )}
                        >
                          <p className="text-gray-900">{notif.title}</p>
                          <p className="text-xs text-gray-500 mt-1">2 hours ago</p>
                        </div>
                      )}
                    </Menu.Item>
                  ))}
                </div>

                <Menu.Item>
                  {({ active }) => (
                    <button
                      className={clsx(
                        'w-full text-left px-4 py-3 text-sm text-primary-600 hover:text-primary-700',
                        active && 'bg-gray-50'
                      )}
                    >
                      View all notifications
                    </button>
                  )}
                </Menu.Item>
              </Menu.Items>
            </Transition>
          </Menu>

          <Menu as="div" className="relative">
            <Menu.Button className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors">
              <UserCircleIcon className="w-8 h-8" />
              <span className="text-sm font-medium text-gray-900">{user?.name}</span>
            </Menu.Button>

            <Transition
              as={Fragment}
              enter="transition ease-out duration-100"
              enterFrom="transform opacity-0 scale-95"
              enterTo="transform opacity-100 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="transform opacity-100 scale-100"
              leaveTo="transform opacity-0 scale-95"
            >
              <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right divide-y divide-gray-100 rounded-lg bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                <Menu.Item>
                  {({ active }) => (
                    <div className={clsx('px-4 py-3', active && 'bg-gray-50')}>
                      <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                      <p className="text-xs text-gray-500">{user?.company}</p>
                    </div>
                  )}
                </Menu.Item>

                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={() => navigate('/settings')}
                      className={clsx(
                        'w-full text-left px-4 py-2 text-sm text-gray-700 hover:text-gray-900',
                        active && 'bg-gray-50'
                      )}
                    >
                      Settings
                    </button>
                  )}
                </Menu.Item>

                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={handleLogout}
                      className={clsx(
                        'w-full text-left px-4 py-2 text-sm text-red-600 hover:text-red-700',
                        active && 'bg-gray-50'
                      )}
                    >
                      Logout
                    </button>
                  )}
                </Menu.Item>
              </Menu.Items>
            </Transition>
          </Menu>
        </div>
      </div>
    </div>
  )
}

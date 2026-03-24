import React, { useState, useMemo } from 'react'
import { ChevronUpDownIcon, ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'

export interface Column<T> {
  key: keyof T | string
  header: string
  sortable?: boolean
  width?: string
  render?: (row: T, index: number) => React.ReactNode
}

interface DataTableProps<T extends { id?: string }> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  pagination?: {
    page: number
    pageSize: number
    total: number
    onPageChange: (page: number) => void
  }
  onRowClick?: (row: T) => void
  selectable?: boolean
  selectedRows?: Set<string>
  onSelectRows?: (rows: Set<string>) => void
  className?: string
}

export const DataTable = React.forwardRef<HTMLTableElement, DataTableProps<any>>(
  (
    {
      columns,
      data,
      loading = false,
      pagination,
      onRowClick,
      selectable = false,
      selectedRows = new Set(),
      onSelectRows,
      className,
    },
    ref
  ) => {
    const [sortBy, setSortBy] = useState<string | null>(null)
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

    const handleSort = (key: string) => {
      if (sortBy === key) {
        setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
      } else {
        setSortBy(key)
        setSortDir('asc')
      }
    }

    const sortedData = useMemo(() => {
      if (!sortBy) return data

      return [...data].sort((a, b) => {
        const aVal = a[sortBy] ?? ''
        const bVal = b[sortBy] ?? ''

        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDir === 'asc'
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal)
        }

        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDir === 'asc' ? aVal - bVal : bVal - aVal
        }

        return 0
      })
    }, [data, sortBy, sortDir])

    const handleSelectAll = () => {
      if (selectedRows.size === sortedData.length) {
        onSelectRows?.(new Set())
      } else {
        onSelectRows?.(new Set(sortedData.map((row) => row.id || String(Math.random()))))
      }
    }

    const handleSelectRow = (id: string) => {
      const newSelected = new Set(selectedRows)
      if (newSelected.has(id)) {
        newSelected.delete(id)
      } else {
        newSelected.add(id)
      }
      onSelectRows?.(newSelected)
    }

    if (loading) {
      return (
        <div className="card p-8 flex justify-center items-center">
          <div className="w-6 h-6 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        </div>
      )
    }

    return (
      <div className={clsx('overflow-x-auto', className)}>
        <table ref={ref} className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {selectable && (
                <th className="px-6 py-3 w-12">
                  <input
                    type="checkbox"
                    checked={sortedData.length > 0 && selectedRows.size === sortedData.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={clsx(
                    'px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider',
                    col.width
                  )}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => handleSort(String(col.key))}
                      className="flex items-center gap-2 hover:text-gray-900 transition-colors"
                    >
                      {col.header}
                      <span>
                        {sortBy === col.key ? (
                          sortDir === 'asc' ? (
                            <ChevronUpIcon className="w-4 h-4" />
                          ) : (
                            <ChevronDownIcon className="w-4 h-4" />
                          )
                        ) : (
                          <ChevronUpDownIcon className="w-4 h-4 opacity-30" />
                        )}
                      </span>
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sortedData.map((row, idx) => (
              <tr
                key={row.id || idx}
                onClick={() => onRowClick?.(row)}
                className={clsx(
                  'hover:bg-gray-50 transition-colors',
                  onRowClick && 'cursor-pointer'
                )}
              >
                {selectable && (
                  <td className="px-6 py-4 w-12">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(row.id || String(idx))}
                      onChange={() => handleSelectRow(row.id || String(idx))}
                      className="w-4 h-4 rounded"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={String(col.key)}
                    className={clsx('px-6 py-4 text-sm text-gray-900', col.width)}
                  >
                    {col.render ? col.render(row, idx) : String(row[col.key as keyof typeof row] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {sortedData.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No data available</p>
          </div>
        )}

        {pagination && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
            <p className="text-sm text-gray-600">
              Showing {(pagination.page - 1) * pagination.pageSize + 1} to{' '}
              {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{' '}
              {pagination.total} results
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => pagination.onPageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-1 text-sm font-medium border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
              >
                Previous
              </button>
              <button
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                disabled={pagination.page * pagination.pageSize >= pagination.total}
                className="px-3 py-1 text-sm font-medium border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }
)

DataTable.displayName = 'DataTable'

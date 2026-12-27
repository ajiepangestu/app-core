import React from 'react'
import { TableCell, TableHeader, TableRow } from '../ui/Table.js'

export interface ChildTableColumn {
  key: string
  label: string
  type?: string
  loadOptions?: (inputValue: string, callback?: any) => any
  placeholder?: string
}

export interface ChildTableHeaderProps {
  columns: ChildTableColumn[]
  deleteLabel?: string
}

export function ChildTableHeader({ columns, deleteLabel = 'Hapus?' }: ChildTableHeaderProps) {
  return (
    <TableHeader className="border-b border-gray-200 dark:border-gray-700">
      <TableRow>
        {[...columns, { key: 'delete', label: deleteLabel }].map((column, index: number) => (
          <TableCell
            key={`${column.key}-${index}`}
            isHeader
            className={`px-2 py-1.5 text-left text-theme-2xs font-semibold uppercase tracking-wider whitespace-nowrap text-gray-600 dark:text-gray-300 ${
              column.key === 'amount'
                ? 'min-w-[100px]'
                : column.key === 'date'
                  ? 'min-w-[90px]'
                  : column.key === 'remarks'
                    ? 'min-w-[80px]'
                    : 'min-w-[70px]'
            }`}
          >
            {column.label}
          </TableCell>
        ))}
      </TableRow>
    </TableHeader>
  )
}

export default ChildTableHeader

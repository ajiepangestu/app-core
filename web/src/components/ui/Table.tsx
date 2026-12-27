import React, { ReactNode } from 'react'
import { cn } from './cn.js'

export interface TableProps {
  children: ReactNode
  className?: string
}

export interface TableHeaderProps {
  children: ReactNode
  className?: string
}

export interface TableBodyProps {
  children: ReactNode
  className?: string
}

export interface TableFooterProps {
  children: ReactNode
  className?: string
}

export interface TableRowProps {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}

export interface TableCellProps {
  children: ReactNode
  isHeader?: boolean
  className?: string
  colSpan?: number
}

export const Table: React.FC<TableProps> = ({ children, className = '' }) => {
  return <table className={cn('min-w-full', className)}>{children}</table>
}

export const TableHeader: React.FC<TableHeaderProps> = ({ children, className = '' }) => {
  return <thead className={className}>{children}</thead>
}

export const TableBody: React.FC<TableBodyProps> = ({ children, className = '' }) => {
  return <tbody className={className}>{children}</tbody>
}

export const TableFooter: React.FC<TableFooterProps> = ({ children, className = '' }) => {
  return <tfoot className={className}>{children}</tfoot>
}

export const TableRow: React.FC<TableRowProps> = ({ children, className = '', style }) => {
  return (
    <tr className={className} style={style}>
      {children}
    </tr>
  )
}

export const TableCell: React.FC<TableCellProps> = ({
  children,
  isHeader = false,
  className = '',
  colSpan,
}) => {
  const CellTag = isHeader ? 'th' : 'td'
  return (
    <CellTag colSpan={colSpan} className={className}>
      {children}
    </CellTag>
  )
}

export default Table

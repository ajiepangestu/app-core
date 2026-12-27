'use client'

import React from 'react'
import Button from './Button.js'
import { Modal } from './Modal.js'

export interface ConfirmDialogProps {
  isOpen: boolean
  title?: string
  description?: React.ReactNode
  confirmText?: string
  cancelText?: string
  loadingText?: string
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
  icon?: React.ReactNode
  confirmVariant?: 'danger' | 'primary'
  renderInPortal?: (content: React.ReactNode) => React.ReactNode
}

function DefaultWarningIcon() {
  return (
    <svg
      className="h-5 w-5 text-warning-500"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  )
}

export function ConfirmDialog({
  isOpen,
  title = 'Konfirmasi',
  description = 'Apakah Anda yakin ingin melanjutkan aksi ini?',
  confirmText = 'Ya, lanjutkan',
  cancelText = 'Batal',
  loadingText = 'Memproses...',
  onConfirm,
  onCancel,
  loading = false,
  icon,
  confirmVariant = 'danger',
  renderInPortal,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      closeable={!loading}
      title={title}
      headerIcon={icon ?? <DefaultWarningIcon />}
      compact={true}
      size="sm"
      zIndex={120000}
      renderInPortal={renderInPortal}
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={confirmVariant}
            onClick={onConfirm}
            disabled={loading}
            className="font-semibold"
          >
            {loading ? loadingText : confirmText}
          </Button>
        </div>
      }
    >
      <div className="p-4 sm:p-5 text-xs text-gray-700 dark:text-gray-300">
        {typeof description === 'string' ? <p>{description}</p> : <div>{description}</div>}
      </div>
    </Modal>
  )
}

export default ConfirmDialog

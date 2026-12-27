'use client'

import React from 'react'
import { ConfirmDialog } from './ConfirmDialog.js'

export interface DeleteModalProps {
  isOpen: boolean
  closeModal: (() => void) | React.Dispatch<React.SetStateAction<boolean>>
  onDelete: () => void
  message?: React.ReactNode
  title?: string
  confirmText?: string
  cancelText?: string
  loading?: boolean
  renderInPortal?: (content: React.ReactNode) => React.ReactNode
}

export function DeleteModal({
  isOpen,
  closeModal,
  onDelete,
  message,
  title = 'Hapus',
  confirmText = 'Hapus',
  cancelText = 'Batal',
  loading = false,
  renderInPortal,
}: DeleteModalProps) {
  const handleClose = () => {
    if (closeModal.length === 1) {
      ;(closeModal as React.Dispatch<React.SetStateAction<boolean>>)(false)
    } else {
      ;(closeModal as () => void)()
    }
  }

  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={title}
      description={message || 'Apakah Anda yakin ingin menghapus item ini?'}
      confirmText={confirmText}
      cancelText={cancelText}
      loading={loading}
      onConfirm={onDelete}
      onCancel={handleClose}
      renderInPortal={renderInPortal}
    />
  )
}

export default DeleteModal

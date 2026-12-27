'use client'

import React from 'react'
import Button from './Button.js'

export interface ModalFooterActionsProps {
  onCancel: () => void
  submitFormId?: string
  onSubmit?: () => void
  submitting?: boolean
  cancelText?: string
  submitText?: string
  loadingText?: string
  submitDisabled?: boolean
  submitVariant?: 'primary' | 'danger'
  className?: string
}

export function ModalFooterActions({
  onCancel,
  submitFormId,
  onSubmit,
  submitting = false,
  cancelText = 'Batal',
  submitText = 'Simpan',
  loadingText = 'Menyimpan...',
  submitDisabled = false,
  submitVariant = 'primary',
  className = 'flex justify-end gap-2',
}: ModalFooterActionsProps) {
  const isDanger = submitVariant === 'danger'

  const handleClick = () => {
    if (onSubmit) {
      onSubmit()
      return
    }
    if (submitFormId && typeof document !== 'undefined') {
      const formEl = document.getElementById(submitFormId) as HTMLFormElement | null
      if (formEl) {
        if (typeof formEl.requestSubmit === 'function') {
          formEl.requestSubmit()
        } else {
          formEl.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))
        }
      }
    }
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        size="xs"
        onClick={onCancel}
        disabled={submitting}
        className="h-7 text-[10px]"
      >
        {cancelText}
      </Button>
      <Button
        type={submitFormId ? 'submit' : 'button'}
        form={submitFormId}
        onClick={handleClick}
        variant={submitVariant}
        size="xs"
        disabled={submitting || submitDisabled}
        className={`h-7 text-[10px] font-bold ${
          isDanger ? 'bg-error-600 hover:bg-error-700 text-white' : 'bg-brand-600 hover:bg-brand-700 text-white'
        }`}
      >
        {submitting ? loadingText : submitText}
      </Button>
    </div>
  )
}

export default ModalFooterActions

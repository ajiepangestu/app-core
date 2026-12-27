'use client'

import React, { useState } from 'react'
import Modal from '../ui/Modal.js'
import ModalFooterActions from '../ui/ModalFooterActions.js'
import { useRenderTimeSync } from '../../hooks/useRenderTimeSync.js'
import { focusFirstErrorOrRequiredField } from '../../utils/formFocus.js'

export type MasterItemLike = { id?: number | string }
export type MasterFieldErrorMap = Record<string, string | boolean | null | undefined>

export interface GenericMasterModalFormRenderProps<FormState extends object, FieldDef = unknown> {
  formId: string
  formData: FormState
  setFormData: React.Dispatch<React.SetStateAction<FormState>>
  showErrorMessage: MasterFieldErrorMap
  setShowErrorMessage: React.Dispatch<React.SetStateAction<MasterFieldErrorMap>>
  submitForm: (e: React.FormEvent<HTMLFormElement>) => Promise<void>
  cancelForm: () => void
  fields: FieldDef[]
}

export interface CreateGenericMasterModalConfig<FieldDef = unknown> {
  extractProblemFieldErrors: (error: unknown) => MasterFieldErrorMap
  extractErrorMessage: (error: unknown) => string
  reportError: (context: string, error: unknown) => void
  renderForm: <FormState extends object>(
    props: GenericMasterModalFormRenderProps<FormState, FieldDef>,
  ) => React.ReactNode
  renderFooter?: (params: {
    onClose: () => void
    formId: string
    isSubmitting: boolean
  }) => React.ReactNode
  compact?: boolean
  bodyClassName?: string
  errorClassName?: string
  formId?: string
}

export interface GenericMasterModalProps<
  Item extends MasterItemLike,
  FormState extends object,
  FieldDef = unknown,
> {
  isOpen: boolean
  onClose: () => void
  item?: Item | null
  titleEntity: string
  initialValues: (item?: Item | null) => FormState
  fields: FieldDef[]
  onSave: (formData: FormState, isEdit: boolean, item?: Item | null) => Promise<void>
  onSuccess?: () => void
}

export function createGenericMasterModal<FieldDef = unknown>({
  extractProblemFieldErrors,
  extractErrorMessage,
  reportError,
  renderForm,
  renderFooter,
  compact = false,
  bodyClassName = 'p-4 sm:p-5 flex flex-col gap-3.5',
  errorClassName = 'rounded-lg bg-error-50 p-2.5 text-xs text-error-600 dark:bg-error-950/20 dark:text-error-400',
  formId = 'generic-master-modal-form',
}: CreateGenericMasterModalConfig<FieldDef>) {
  return function GenericMasterModal<Item extends MasterItemLike, FormState extends object>({
    isOpen,
    onClose,
    item,
    titleEntity,
    initialValues,
    fields,
    onSave,
    onSuccess,
  }: GenericMasterModalProps<Item, FormState, FieldDef>) {
    const [formData, setFormData] = useState<FormState>(() => initialValues(item))
    const [showErrorMessage, setShowErrorMessage] = useState<MasterFieldErrorMap>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [globalError, setGlobalError] = useState<string | null>(null)

    const isEditMode = !!item
    useRenderTimeSync({
      dependencies: [isOpen, item],
      isEnabled: isOpen,
      onSync: () => {
        setFormData(initialValues(item))
        setShowErrorMessage({})
        setGlobalError(null)
      },
    })

    const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setIsSubmitting(true)
      setGlobalError(null)

      try {
        await onSave(formData, isEditMode, item)
        await onSuccess?.()
        onClose()
      } catch (err: unknown) {
        const fieldErrors = extractProblemFieldErrors(err)
        if (Object.keys(fieldErrors).length > 0) {
          setShowErrorMessage((prev) => ({ ...prev, ...fieldErrors }))
          setTimeout(() => focusFirstErrorOrRequiredField(formId), 50)
        } else {
          reportError('save master item', err)
          setGlobalError(extractErrorMessage(err))
        }
      } finally {
        setIsSubmitting(false)
      }
    }

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isEditMode ? `Edit ${titleEntity}` : `Tambah ${titleEntity} Baru`}
        size="md"
        compact={compact}
        footer={
          renderFooter ? (
            renderFooter({ onClose, formId, isSubmitting })
          ) : (
            <ModalFooterActions
              onCancel={onClose}
              submitFormId={formId}
              submitting={isSubmitting}
            />
          )
        }
      >
        <div className={bodyClassName}>
          {globalError && <div className={errorClassName}>{globalError}</div>}

          {renderForm({
            formId,
            formData,
            setFormData,
            showErrorMessage,
            setShowErrorMessage,
            submitForm: handleSave,
            cancelForm: onClose,
            fields,
          })}
        </div>
      </Modal>
    )
  }
}

export default createGenericMasterModal

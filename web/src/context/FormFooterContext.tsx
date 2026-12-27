'use client'

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

export type FormFooterConfig = {
  show: boolean
  isSubmitting: boolean
  submitLabel: string
  isFormValid: boolean
  showSaveOnly?: boolean
  saveOnlyLabel?: string
  hideSubmit?: boolean
}

type FormFooterContextType = {
  config: FormFooterConfig
  updateFooter: (
    config: FormFooterConfig,
    onSubmit: () => void,
    onCancel: () => void,
    onSaveOnly?: () => void,
  ) => void
  clearFooter: () => void
  submit: () => void
  cancel: () => void
  saveOnly: () => void
}

const DEFAULT_CONFIG: FormFooterConfig = {
  show: false,
  isSubmitting: false,
  submitLabel: 'Kirim',
  isFormValid: true,
  showSaveOnly: false,
  saveOnlyLabel: 'Simpan Data',
}

function isSameFooterConfig(a: FormFooterConfig, b: FormFooterConfig): boolean {
  return (
    a.show === b.show &&
    a.isSubmitting === b.isSubmitting &&
    a.submitLabel === b.submitLabel &&
    a.isFormValid === b.isFormValid &&
    Boolean(a.showSaveOnly) === Boolean(b.showSaveOnly) &&
    (a.saveOnlyLabel ?? '') === (b.saveOnlyLabel ?? '') &&
    Boolean(a.hideSubmit) === Boolean(b.hideSubmit)
  )
}

const FormFooterContext = createContext<FormFooterContextType>({
  config: DEFAULT_CONFIG,
  updateFooter: () => {},
  clearFooter: () => {},
  submit: () => {},
  cancel: () => {},
  saveOnly: () => {},
})

export function FormFooterProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<FormFooterConfig>(DEFAULT_CONFIG)
  const submitRef = useRef<() => void>(() => {})
  const cancelRef = useRef<() => void>(() => {})
  const saveOnlyRef = useRef<() => void>(() => {})

  const updateFooter = useCallback(
    (
      newConfig: FormFooterConfig,
      onSubmit: () => void,
      onCancel: () => void,
      onSaveOnly?: () => void,
    ) => {
      submitRef.current = onSubmit
      cancelRef.current = onCancel
      saveOnlyRef.current = onSaveOnly || (() => {})
      setConfig((prev) => (isSameFooterConfig(prev, newConfig) ? prev : newConfig))
    },
    [],
  )

  const clearFooter = useCallback(() => {
    setConfig((prev) => (isSameFooterConfig(prev, DEFAULT_CONFIG) ? prev : DEFAULT_CONFIG))
  }, [])

  const submit = useCallback(() => submitRef.current(), [])
  const cancel = useCallback(() => cancelRef.current(), [])
  const saveOnly = useCallback(() => saveOnlyRef.current(), [])

  const contextValue = useMemo(
    () => ({ config, updateFooter, clearFooter, submit, cancel, saveOnly }),
    [config, updateFooter, clearFooter, submit, cancel, saveOnly],
  )

  return <FormFooterContext.Provider value={contextValue}>{children}</FormFooterContext.Provider>
}

export function useFormFooter() {
  return useContext(FormFooterContext)
}

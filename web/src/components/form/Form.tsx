import React, { FC, FormEvent, ReactNode } from 'react'
import { cn } from '../ui/cn.js'

export interface FormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  children: ReactNode
  className?: string
  id?: string
  noValidate?: boolean
}

export const Form: FC<FormProps> = ({ onSubmit, children, className, id, noValidate = true }) => {
  return (
    <form
      id={id}
      noValidate={noValidate}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(event)
      }}
      className={cn(className)}
    >
      {children}
    </form>
  )
}

export default Form

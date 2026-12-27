import { createElement } from 'react'

interface AlertMessageProps {
  message: string
}

export default function AlertMessage({ message }: AlertMessageProps) {
  return createElement('div', { className: 'whitespace-pre-wrap' }, message)
}

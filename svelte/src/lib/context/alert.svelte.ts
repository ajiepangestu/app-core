import { getContext, setContext } from 'svelte'

export type AlertType = 'success' | 'error' | 'warning' | 'info'

export interface AlertItem {
  id: string
  type: AlertType
  title?: string
  message: string
  href?: string
  duration?: number
}

export type ShowAlertInput = Omit<AlertItem, 'id'>

const ALERT_CONTEXT_KEY = Symbol('svelte-core:alert')

export class AlertState {
  alerts = $state<AlertItem[]>([])
  private timers = new Map<string, ReturnType<typeof setTimeout>>()

  showAlert = (input: ShowAlertInput): string => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const item: AlertItem = { id, ...input }
    this.alerts = [...this.alerts, item]

    const duration = input.duration ?? 5000
    if (duration > 0) {
      const timer = setTimeout(() => this.closeAlert(id), duration)
      this.timers.set(id, timer)
    }
    return id
  }

  closeAlert = (id?: string): void => {
    if (!id) {
      for (const timer of this.timers.values()) clearTimeout(timer)
      this.timers.clear()
      this.alerts = []
      return
    }
    const timer = this.timers.get(id)
    if (timer) {
      clearTimeout(timer)
      this.timers.delete(id)
    }
    this.alerts = this.alerts.filter((a) => a.id !== id)
  }
}

export function provideAlertContext(): AlertState {
  return setContext(ALERT_CONTEXT_KEY, new AlertState())
}

export function useAlert(): AlertState {
  return getContext<AlertState>(ALERT_CONTEXT_KEY)
}

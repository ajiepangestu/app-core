let loadingCallbacks: {
  showLoading?: () => void
  closeLoading?: () => void
} = {}

let alertCallbacks: {
  showAlert?: (alert: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) => void
  closeAlert?: () => void
} = {}

let authCallbacks: {
  onUnauthorized?: () => void
} = {}

// Loading
export const registerLoadingCallbacks = (callbacks: typeof loadingCallbacks) => {
  loadingCallbacks = callbacks
}

export const showLoading = () => {
  loadingCallbacks.showLoading?.()
}

export const closeLoading = () => {
  loadingCallbacks.closeLoading?.()
}

export const registerAlertCallbacks = (callbacks: typeof alertCallbacks) => {
  alertCallbacks = callbacks
}

export const showAlert = (alert: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) => {
  alertCallbacks.showAlert?.(alert)
}

export const closeAlert = () => {
  alertCallbacks.closeAlert?.()
}

export const registerAuthCallbacks = (callbacks: typeof authCallbacks) => {
  authCallbacks = callbacks
}

export const notifyUnauthorized = () => {
  authCallbacks.onUnauthorized?.()
}

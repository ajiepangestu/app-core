import { getContext, setContext } from 'svelte'

const LOADING_CONTEXT_KEY = Symbol('svelte-core:loading')

export class LoadingState {
  isLoading = $state(false)
  message = $state('Memuat...')
  private count = 0

  showLoading = (message = 'Memuat...'): void => {
    this.count += 1
    this.message = message
    this.isLoading = true
  }

  closeLoading = (): void => {
    this.count = Math.max(0, this.count - 1)
    if (this.count === 0) {
      this.isLoading = false
    }
  }

  resetLoading = (): void => {
    this.count = 0
    this.isLoading = false
  }
}

export function provideLoadingContext(): LoadingState {
  return setContext(LOADING_CONTEXT_KEY, new LoadingState())
}

export function useLoading(): LoadingState {
  return getContext<LoadingState>(LOADING_CONTEXT_KEY)
}

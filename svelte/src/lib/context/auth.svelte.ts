import { getContext, setContext } from 'svelte'

export interface AuthUser {
  id: number
  username: string
  full_name?: string
  email?: string
  role: string
  branch_id?: number | null
  branch_name?: string | null
  is_superuser?: boolean
}

const AUTH_CONTEXT_KEY = Symbol('svelte-core:auth')

export class AuthState {
  currentUser = $state<AuthUser | null>(null)

  constructor(initialUser: AuthUser | null = null) {
    this.currentUser = initialUser
  }

  setCurrentUser = (user: AuthUser | null): void => {
    this.currentUser = user
  }

  clearSession = (): void => {
    this.currentUser = null
  }
}

export function provideAuthContext(initialUser: AuthUser | null = null): AuthState {
  return setContext(AUTH_CONTEXT_KEY, new AuthState(initialUser))
}

export function useAuth(): AuthState {
  return getContext<AuthState>(AUTH_CONTEXT_KEY)
}

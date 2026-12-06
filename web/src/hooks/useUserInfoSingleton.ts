'use client'

import { useAuth, type AuthUserShape } from '../context/AuthContext.js'

export function useUserInfoSingleton<TUser extends AuthUserShape = AuthUserShape>() {
  const { currentUser, isLoading } = useAuth<TUser>()

  return {
    currentUser,
    isLoading,
  }
}

export default useUserInfoSingleton

'use client'

export interface RbacManageAccessDeps {
  useAuth: () => { isAuthenticated: boolean; isLoading: boolean }
  fetchWithAuth: (options: { url: string }) => Promise<Response>
  useSWR: <Data = boolean>(
    key: string | null,
    fetcher: (url: string) => Promise<Data>,
  ) => { data?: Data; isLoading: boolean }
}

export function createUseRbacManageAccess({ useAuth, fetchWithAuth, useSWR }: RbacManageAccessDeps) {
  async function fetchRbacAccess(url: string): Promise<boolean> {
    const response = await fetchWithAuth({ url })
    if (!response.ok) return false
    const payload = (await response.json()) as { can_manage?: boolean }
    return Boolean(payload.can_manage)
  }

  return function useRbacManageAccess() {
    const { isAuthenticated, isLoading: authLoading } = useAuth()
    const { data, isLoading } = useSWR<boolean>(isAuthenticated ? '/api/rbac/access' : null, fetchRbacAccess)

    return {
      canManageRbac: Boolean(data),
      isLoading: authLoading || (isAuthenticated && isLoading),
    }
  }
}

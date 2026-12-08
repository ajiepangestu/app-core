'use client';
export function createUseRbacManageAccess({ useAuth, fetchWithAuth, useSWR }) {
    async function fetchRbacAccess(url) {
        const response = await fetchWithAuth({ url });
        if (!response.ok)
            return false;
        const payload = (await response.json());
        return Boolean(payload.can_manage);
    }
    return function useRbacManageAccess() {
        const { isAuthenticated, isLoading: authLoading } = useAuth();
        const { data, isLoading } = useSWR(isAuthenticated ? '/api/rbac/access' : null, fetchRbacAccess);
        return {
            canManageRbac: Boolean(data),
            isLoading: authLoading || (isAuthenticated && isLoading),
        };
    };
}

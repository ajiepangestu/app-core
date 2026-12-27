'use client';
import { useMemo, useSyncExternalStore } from 'react';
const subscribeNoop = () => () => { };
export function createUseRoleAccess({ useUserInfo, rolePermissions, validRoles, guestRole, roleAliases = {}, requireMount = false, }) {
    const validRoleSet = new Set(validRoles);
    return function useBaseRoleAccess() {
        const { currentUser, isLoading } = useUserInfo();
        const isMounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
        const effectiveUser = requireMount && !isMounted ? null : (currentUser ?? null);
        const userRole = useMemo(() => {
            const rawRole = (effectiveUser?.role || effectiveUser?.group_names?.[0] || '').toLowerCase();
            if (!rawRole)
                return guestRole;
            if (roleAliases[rawRole])
                return roleAliases[rawRole];
            if (validRoleSet.has(rawRole))
                return rawRole;
            return guestRole;
        }, [effectiveUser]);
        const permissions = useMemo(() => rolePermissions[userRole], [userRole]);
        const canView = (module) => Boolean(permissions[module]?.view);
        const canCreate = (module) => Boolean(permissions[module]?.create);
        const canEdit = (module) => Boolean(permissions[module]?.edit);
        const canDelete = (module) => Boolean(permissions[module]?.delete);
        const hasWriteAccess = (module) => Boolean(permissions[module]?.create || permissions[module]?.edit || permissions[module]?.delete);
        const hasFullAccess = (module) => {
            const mod = permissions[module];
            return Boolean(mod?.view && mod?.create && mod?.edit && mod?.delete);
        };
        return {
            userRole,
            currentUser: effectiveUser,
            permissions,
            isReady: requireMount ? isMounted && !isLoading : !isLoading,
            canView,
            canCreate,
            canEdit,
            canDelete,
            hasWriteAccess,
            hasFullAccess,
        };
    };
}
